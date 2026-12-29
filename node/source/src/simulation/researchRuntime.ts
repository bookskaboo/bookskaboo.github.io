import { hasEncounteredCamp } from '../domain/encounters';
import { finishSurvey } from './expeditions';
import { isExpeditionProject } from '../content/expeditions';
import { atResearchCap, reconcileHole, FINAL_CORE_PRODUCTION } from '../content/endgame';
import { getResearchCostsForState, getResearchProject, isResearchAvailable, mapNodePricingPhaseForState, remainingMapNodePurchases, RESEARCH_PROJECTS } from '../content/research';
import { NODE_DEFINITIONS } from '../content/nodes';
import { hasNodeBehavior } from '../content/nodeCapabilities';
import type { GameEvent, GameState, ItemId, MachineNode, NodeKind } from '../domain/types';
import { isResearchCycleActive } from './researchStatus';
import { RESEARCH_CENTER_BASE_CYCLE_MS } from '../content/researchTiming';
import { RESEARCH_QUEUE_LIMIT, type QueueResearchOptions, type QueueResearchResult } from '../content/researchQueue';
import { applyCartUpgrades } from '../content/cartUpgrades';
import { destinationMapCosts, pendingMapPayment, usesDestinationMapPricing, canPurchaseMap } from './mapExpansion';

/** Research lifecycle owns payments, milestones, and project selection. State is read lazily so undo/load remain valid. */
export class ResearchRuntime {
  constructor(
    private readonly getState: () => GameState,
    private readonly publish: () => void,
    private readonly event: (type: GameEvent['type'], message: string, projectId: string, elapsedMs: number) => void,
    private readonly journalElapsedMs: () => number,
    private readonly efficiencyMultiplier: (kind: NodeKind) => number,
    private readonly onAreaExpanded: (projectId: 'areaExpansion1'|'areaExpansion2') => void,
    private readonly onMapFunded: (destination: string) => boolean,
  ) {}

  private get state() { return this.getState(); }

  reconcileResearchSelection() {
    const research = this.state.research;
    // Opting into banked points retains a saved bill and payments, but frees its target.
    if (this.state.mapResearchMode === 'points' && research.mapNodeQuote) delete research.mapNodeQuote.destination;
    if (research.queue !== undefined) research.queue = Array.isArray(research.queue)
      ? [...new Set(research.queue)].filter(id => typeof id === 'string' && this.queueProjectValid(id)).slice(0, RESEARCH_QUEUE_LIMIT) : [];
    if (typeof research.paused !== 'boolean') delete research.paused;
    if (!research.mapNodeQuote?.destination) research.mapNodePricingPhase ??= mapNodePricingPhaseForState(research);
    const selectedId = this.state.research.selected;
    if (!selectedId) { this.advanceQueue(); return; }
    const project = getResearchProject(selectedId);
    const invalid = !project || atResearchCap(project, this.state.research) || project.trigger || !isResearchAvailable(project, this.state.research.completed)
      || (!project.repeatable && this.state.research.completed.includes(selectedId))
      || (selectedId === 'mapNode' && !research.mapNodeQuote?.destination && remainingMapNodePurchases(this.state) === 0);
    if (!invalid) { if (selectedId === 'mapNode') this.quoteMapNodeResearch(); return; }
    // Catalog changes may add prerequisites to a project that already has payments.
    if (project && !isResearchAvailable(project, research.completed) && Object.values(research.contributed).some(amount => (amount ?? 0) > 0)) {
      (research.projectContributions ??= {})[selectedId] = { ...research.contributed };
    }
    this.state.research.selected = undefined;
    this.state.research.contributed = {};
    if (selectedId === 'mapNode') delete research.mapNodeQuote;
    this.advanceQueue();
  }

  private queueProjectValid(id: string) {
    if (this.state.research.expeditions ? id==='mapNode' : isExpeditionProject(id)) return false;
    const project = getResearchProject(id);
    return Boolean(project && !project.trigger && !atResearchCap(project, this.state.research)
      && (project.repeatable || !this.state.research.completed.includes(id))
      && (id !== 'mapNode' || remainingMapNodePurchases(this.state) > 0 || this.state.research.mapNodeQuote?.destination));
  }

  private advanceQueue() {
    const research = this.state.research;
    if (!research.queue) return;
    research.queue = research.queue.filter(id => this.queueProjectValid(id));
    if (research.paused || research.selected || !research.queue.length) return;
    this.selectResearch(research.queue[0], true);
  }

  queueResearch(id: string, { adoptSelected = true }: QueueResearchOptions = {}): QueueResearchResult {
    const research = this.state.research;
    const project = getResearchProject(id);
    if (!this.queueProjectValid(id) || !project || !isResearchAvailable(project, research.completed)) return 'unavailable';
    if (id === 'mapNode' && usesDestinationMapPricing(this.state) && !pendingMapPayment(this.state)) return 'map-destination';
    if (adoptSelected && !research.queue && research.selected === id) { research.queue = [id]; this.publish(); return 'added'; }
    const queue = research.queue ?? (adoptSelected && research.selected ? [research.selected] : []);
    if (queue.includes(id)) return 'duplicate';
    if (queue.length >= RESEARCH_QUEUE_LIMIT) return 'full';
    research.queue = [...queue, id];
    this.advanceQueue();
    this.publish();
    return 'added';
  }

  removeQueuedResearch(id: string) {
    const research = this.state.research;
    if (!research.queue?.includes(id)) return;
    research.queue = research.queue.filter(queued => queued !== id);
    if (research.selected === id) this.selectResearch(undefined, true);
    this.advanceQueue();
    this.publish();
  }

  /** Return from a priority task without changing the player's explicit pause. */
  releasePriorityResearch(id: string) {
    const research = this.state.research;
    if (research.selected !== id) return;
    // Earlier queues may have adopted the priority task as their first card.
    if (research.queue) research.queue = research.queue.filter(queued => queued !== id);
    this.selectResearch(undefined, true);
    this.advanceQueue();
    this.publish();
  }

  setResearchPaused(paused: boolean) {
    this.state.research.paused = paused;
    if (!paused) this.advanceQueue();
    this.publish();
  }


  quoteMapNodeResearch() {
    const research = this.state.research;
    const completion = research.repeatableCompletions?.mapNode ?? 0;
    if (research.mapNodeQuote?.completion === completion) return;
    const phase = mapNodePricingPhaseForState(research);
    if (phase) research.mapNodePricingPhase = phase;
    research.mapNodeQuote = { completion, costs: getResearchCostsForState(getResearchProject('mapNode')!, research) };
  }


  completeResearch(projectId: string, elapsedMs = this.journalElapsedMs()) {
    const project = getResearchProject(projectId);
    if (!project || atResearchCap(project, this.state.research)) return;
    if (!project.repeatable && !this.state.research.unlocked.includes(projectId)) this.state.research.unlocked.push(projectId);
    if (project.repeatable) {
      const repeatable = this.state.research.repeatableCompletions ??= {};
      repeatable[projectId] = (repeatable[projectId] ?? 0) + 1;
    } else if (!this.state.research.completed.includes(projectId)) {
      this.state.research.completed.push(projectId);
    }
    finishSurvey(this.state,projectId);
    if (projectId === 'trucks' || projectId === 'trains' || projectId === 'trainFreightCapacity') applyCartUpgrades(this.state);
    if (projectId === 'areaExpansion1' || projectId === 'areaExpansion2') this.onAreaExpanded(projectId);
    if (projectId === 'efficientLandfill') for (const sector of Object.values(this.state.sectors)) for (const node of sector.nodes) if(node.kind==='big-hole') reconcileHole(node,this.state);
    const destination = projectId === 'mapNode' ? this.state.research.mapNodeQuote?.destination : undefined;
    const opened = destination !== undefined && this.onMapFunded(destination);
    if (projectId === 'exploration' || (projectId === 'mapNode' && !opened)) this.state.research.mapPoints++;
    if (projectId === 'mapNode') delete this.state.research.mapNodeQuote;
    if (this.state.research.projectContributions) delete this.state.research.projectContributions[projectId];
    if (this.state.research.selected === projectId) { this.state.research.contributed = {}; this.state.research.selected = undefined; this.resetResearchCycles(); }
    if(projectId==='precisionControl'&&!this.state.research.completed.includes('sortingTools'))this.completeResearch('sortingTools', elapsedMs);
    for (const definition of Object.values(NODE_DEFINITIONS)) {
      if (!definition.hidden && definition.unlockResearch === projectId) (this.state.discoveryTimes ??= {})[definition.kind] ??= elapsedMs;
    }
    const outcome = project.trigger ? `${project.name} unlocked.` : `${project.name} research complete.`;
    this.event('ResearchCompleted', `${outcome} ${opened ? 'Map node unlocked.' : project.unlock}`, projectId, elapsedMs);
    if (this.state.research.queue) this.state.research.queue = this.state.research.queue.filter(id => id !== projectId);
    this.advanceQueue();
  }


  evaluateMilestones() {
    const elapsedMs = this.journalElapsedMs();
    const produced = this.state.produced ?? {};
    if ((produced['final-core'] ?? 0) > 0) this.state.finalCoreProduced = true;
    if (this.state.finalCoreProduced && !this.state.research.completed.includes(FINAL_CORE_PRODUCTION)) {
      this.state.research.completed.push(FINAL_CORE_PRODUCTION);
      if (!this.state.research.unlocked.includes(FINAL_CORE_PRODUCTION)) this.state.research.unlocked.push(FINAL_CORE_PRODUCTION);
    }
    const extracted = this.state.extracted ?? {};
    const nodes = Object.values(this.state.sectors).flatMap((sector) => sector.nodes);
    for (const project of RESEARCH_PROJECTS) {
      if (!project.trigger || this.state.research.completed.includes(project.id)) continue;
      if (this.state.mod?.research[project.id]?.trigger && !isResearchAvailable(project, this.state.research.completed)) continue;
      const complete = project.trigger.id === 'complex-core-unlocked' ? this.state.research.completed.includes('complexCore')
        : project.trigger.id === 'complex-core-produced' ? (produced['command-core'] ?? 0) > 0
        : project.trigger.id === 'encounter' ? (project.trigger.kinds??[]).some(kind=>this.state.encounters?.includes(kind))
        : project.trigger.id === 'dwarven-mythril-produced' ? Boolean(this.state.dwarvenMythrilProduced)
        : project.trigger.id === 'precision-control' ? this.state.research.completed.includes('precisionControl')
        : project.trigger.id === 'connection' ? Boolean(this.state.hasCreatedConnection)
        : project.trigger.id === 'assembler-built' ? nodes.some((node) => node.kind === 'assembler')
        : project.trigger.id === 'simple-core-produced' ? (produced['simple-core'] ?? 0) > 0
        : project.trigger.id === 'basic-core-produced' ? (produced['basic-core'] ?? 0) > 0
        : project.trigger.id === 'wood-extracted' ? (extracted.wood ?? 0) > 0
        : project.trigger.id === 'motor-produced' ? (produced.motor ?? 0) > 0
        : project.trigger.id === 'metal-extracted' ? (extracted.iron ?? 0) + (extracted.copper ?? 0) + (extracted.mythril ?? 0) > 0
        : project.trigger.id === 'plate-produced' ? (produced['iron-plate'] ?? 0) + (produced['copper-plate'] ?? 0) + (produced['mythril-plate'] ?? 0) > 0
        : project.trigger.id === 'refiner-unlocked' ? this.state.research.completed.includes('refiner')
        : project.trigger.id === 'refiner-produced' ? Boolean(this.state.hasProducedWithRefiner)
        : project.trigger.id === 'monster-camp' ? hasEncounteredCamp(this.state)
        : false;
      if (complete) this.completeResearch(project.id, elapsedMs);
    }
    this.advanceQueue();
  }


  simulateResearch(node: MachineNode, dt: number) {
    if (this.state.research.paused) return;
    const selected = getResearchProject(this.state.research.selected);
    if (!selected || atResearchCap(selected, this.state.research) || selected.trigger || !isResearchAvailable(selected, this.state.research.completed) || (!selected.repeatable && this.state.research.completed.includes(selected.id))) { node.progressMs = 0; return; }
    if (selected.id === 'mapNode') {
      if (!this.state.research.mapNodeQuote?.destination && remainingMapNodePurchases(this.state) === 0) { this.reconcileResearchSelection(); node.progressMs = 0; return; }
      this.quoteMapNodeResearch();
      const destination = this.state.research.mapNodeQuote?.destination;
      if (destination) {
        const [x,y]=destination.split(',').map(Number);
        if (!canPurchaseMap(this.state,x,y)) { node.progressMs=0; return; }
      }
    }
    const costs = getResearchCostsForState(selected, this.state.research);
    const outstanding = Object.keys(costs).filter((item) => (this.state.research.contributed[item as ItemId] ?? 0) < (costs[item as ItemId] ?? 0)) as ItemId[];
    if (!outstanding.length) {node.progressMs=0;this.completeResearch(selected.id);return;}
    if (outstanding.some((item) => (node.input[item] ?? 0) <= 0)) { node.progressMs = 0; return; }
    node.progressMs += dt;
    const duration = RESEARCH_CENTER_BASE_CYCLE_MS * this.efficiencyMultiplier(node.kind);
    if (node.progressMs < duration) return;
    node.progressMs %= duration;
    // One research iteration consumes a complete synchronized core set.
    // Credit every still-required type atomically, so a slow input cannot
    // drain faster core streams while research waits for its next batch.
    for (const item of outstanding) {
      node.input[item]!--;
      this.state.research.contributed[item] = (this.state.research.contributed[item] ?? 0) + 1;
    }
    node.researchConsumption = { atMs: this.state.playTimeMs, cycleMs: duration };
    const complete = Object.entries(costs).every(([item, cost]) => (this.state.research.contributed[item as ItemId] ?? 0) >= (cost ?? 0));
    if (complete) this.completeResearch(selected.id);
    if (!isResearchCycleActive(node, this.state.research)) node.progressMs = 0;
  }


  startMapResearch(x: number, y: number) {
    const research = this.state.research;
    if (research.mapPoints > 0 && !(research.mapNodeQuote?.destination===`${x},${y}` && pendingMapPayment(this.state))) return false;
    const costs = destinationMapCosts(this.state, x, y);
    if (!costs) return false;
    const destination = `${x},${y}`;
    if (research.mapNodeQuote?.destination !== destination && pendingMapPayment(this.state)) return false;
    if (research.mapNodeQuote?.destination !== destination) {
      research.mapNodeQuote = { completion: research.repeatableCompletions?.mapNode ?? 0, costs, destination };
      if (research.selected === 'mapNode') {
        this.resetResearchCycles(true);
        this.publish();
        return true;
      }
    }
    this.selectResearch('mapNode');
    return true;
  }

  selectResearch(id?: string, fromQueue = false) {
    if (id && (this.state.research.expeditions ? id==='mapNode' : isExpeditionProject(id))) return;
    const research = this.state.research;
    const current = research.selected;
    const project = getResearchProject(id);
    if (id === current || (id && (!project || atResearchCap(project, research) || project.trigger ||
      !isResearchAvailable(project, research.completed) || (!project.repeatable && research.completed.includes(id))))) return;
    if (id === 'mapNode' && !research.mapNodeQuote?.destination &&
      (!remainingMapNodePurchases(this.state) || (usesDestinationMapPricing(this.state) && !pendingMapPayment(this.state)))) return;
    const contributions = research.projectContributions ??= {};
    if (current) contributions[current] = { ...research.contributed };
    if (current === 'mapNode' && this.state.mapResearchMode !== 'points' && !research.mapNodeQuote?.destination &&
      (!usesDestinationMapPricing(this.state) || !pendingMapPayment(this.state))) delete research.mapNodeQuote;
    research.selected = id;
    if (!fromQueue && id === undefined && research.queue?.length) research.paused = true;
    if (id === 'mapNode') this.quoteMapNodeResearch();
    research.contributed = { ...(id ? contributions[id] : {}) };
    this.resetResearchCycles(true);
    this.publish();
  }

  resetResearchCycles(clearConsumption = false) { Object.values(this.state.sectors).forEach((sector) => sector.nodes.filter((node) => hasNodeBehavior(node.kind, 'research')).forEach((node) => { node.progressMs = 0; if (clearConsumption) delete node.researchConsumption; })); }
}
