import { useEffect } from 'react';
import { BUILDABLE_NODES, isNodeUnlocked, getBuildNodeDefinition } from '../../content/nodes';
import { getResearchProject } from '../../content/research';
import type { GameState, NodeDefinition, NodeKind } from '../../domain/types';
import { NodeIcon } from '../NodeIcon';
import { PanelHeader } from '../PanelHeader';
import { Dialog } from '../components/Dialog';

export function BuildPanel({ canBuild, training, extra, focusKind, game, category, setCategory, showAllNodes, onChoose, onClose }: { canBuild(kind: NodeKind): boolean; training?: boolean; extra?: React.ReactNode; focusKind?: NodeKind; game: GameState; category: string; setCategory(v: string): void; showAllNodes: boolean; onChoose(k: NodeKind): void; onClose(): void }) {
  useEffect(() => { if (!focusKind) return; const frame = requestAnimationFrame(() => { const target = document.querySelector<HTMLElement>(`[data-build-kind="${focusKind}"]`); target?.scrollIntoView({ block: 'center' }); target?.focus({ preventScroll: true }); }); return () => cancelAnimationFrame(frame); }, [focusKind]);
  const selectedCategory = nodeCategoryOrder.includes(category) ? category : 'All';
  const nodes = BUILDABLE_NODES.filter(node =>
    training ? canBuild(node.kind) :
      !(node.kind === 'expeditionCenter' && (game.mod || game.research.expeditions)) &&
      (showAllNodes || isNodeUnlocked(node.kind, game.research.unlocked)) && (selectedCategory === 'All' || buildCategory(node) === selectedCategory)
  ).map(node => getBuildNodeDefinition(node.kind, game.research.completed));
  return <div className="modal-backdrop"><Dialog panel className="modal build-modal glass" aria-label="Build" modal={!training} onDismiss={onClose}>
    <PanelHeader title="Build" onClose={onClose} />
    {!training && <div className="category-tabs">{nodeCategoryOrder.map(name => (
      <button key={name} disabled={name !== 'All' && !BUILDABLE_NODES.some(node => buildCategory(node) === name && canBuild(node.kind))}
        className={selectedCategory === name ? 'active' : ''} onClick={() => setCategory(name)}>{name}</button>
    ))}</div>}
    {extra}
    <div className="build-list">
      {nodes.map(node => {
        const unlocked = isNodeUnlocked(node.kind, game.research.unlocked);
        const required = getResearchProject(node.unlockResearch);
        const lockedDescription = required ? `Research required: ${required.name}` : 'Unavailable in this factory.';
        return <button key={node.kind} data-build-kind={node.kind} disabled={!unlocked || !canBuild(node.kind)}
          className={`build-card ${unlocked ? '' : 'locked'}`} data-tooltip={node.name}
          data-tooltip-detail={unlocked ? `${buildCategory(node)} · ${node.description}` : lockedDescription}
          style={{ '--node-color': node.accentCss, '--tooltip-tone': node.accentCss } as React.CSSProperties} onClick={() => onChoose(node.kind)}>
          <i>{unlocked ? <NodeIcon kind={node.kind} completedResearch={game.research.completed} /> : '◇'}</i>
          <span><b>{node.name}</b><small>{unlocked ? node.description : lockedDescription}</small></span>
          <em>{unlocked ? 'Build' : 'Locked'}</em>
        </button>;
      })}
      {nodes.length === 0 && <div className="empty-state">Nothing unlocked here yet. The catalog remains optimistic.</div>}
    </div>
  </Dialog></div>;
}

const nodeCategoryOrder = ['All', 'Production', 'Logistics', 'Research'];
const buildCategory = (node: NodeDefinition) => node.category === 'Extraction' ? 'Production' : node.category;
