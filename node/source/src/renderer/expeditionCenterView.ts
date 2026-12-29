import { dispatchTime, expeditionQuote, routes } from '../content/expeditions';
import { remainingMapNodePurchases } from '../content/research';
import type { GameState, MachineNode } from '../domain/types';
import { expeditionOrders } from '../simulation/expeditions';
export function expeditionCards(node: MachineNode, game: GameState) {
  const r = game.research;
  const orders = expeditionOrders(r,node);
  if (!orders.length) {
    const funded = !remainingMapNodePurchases(game);
    const preview = !funded && !r.expeditions?.completed.local;
    return [{
      title: funded ? 'All points funded' : preview ? 'Local Survey' : 'No trip queued',
      status: funded ? '' : preview ? 'Preview' : 'Idle',
      hint: funded ? 'Deliveries stopped' : 'Click to queue a trip',
      rows: preview ? expeditionQuote(r,'local').map(([item,need]) =>
        ({item, need, have: Math.min(need,node.input[item] ?? 0)})) : [],
    }];
  }
  return orders.map(({trip,bill,missing}) => ({
    title: routes[trip.route].name,
    status: r.expeditions?.paused ? 'Paused' : missing.length ? 'Loading'
      : Math.ceil((dispatchTime(trip.route)-trip.elapsed)/1000)+'s left',
    hint: '',
    rows: bill.map(([item,need]) => ({
      item, need, have: need - (missing.find(([key]) => key === item)?.[1] ?? 0),
    })),
  }));
}
