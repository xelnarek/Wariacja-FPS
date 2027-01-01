import { actions } from '../game/input';

type Bindings = Record<string,string>;
const keys = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter(k => !'PVCX'.includes(k)).map(k => 'Key' + k)
  .concat(['Space','ShiftLeft','AltLeft']);

export function BindingsEditor({pl, bindings = {}, update}: {pl:boolean; bindings?:Bindings; update:(next:Bindings)=>void}) {
  function bind(action: string, key: string) {
    const other = actions.find(([a]) => (bindings[a] ?? a) === key);
    const next = {...bindings, [action]:key};
    if (other) next[other[0]] = bindings[action] ?? action;
    update(next);
  }
  return <details className="gothic-card p-4 text-sm">
    <summary className="cursor-pointer text-[#efba76]">{pl ? 'Przypisanie klawiszy' : 'Key bindings'}</summary>
    <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
      {actions.map(([action,polish,english]) => <label key={action} className="flex items-center justify-between gap-2">
        {pl ? polish : english}
        <select className="border border-amber-900 bg-zinc-950 p-1" value={bindings[action] ?? action}
          onChange={event => bind(action,event.target.value)}>
          {keys.map(key => <option key={key} value={key}>{key.replace('Key','')}</option>)}
        </select>
      </label>)}
    </div>
    <button className="gothic-btn mt-3 px-3 py-2" onClick={()=>update({})}>{pl?'Przywróć domyślne':'Reset bindings'}</button>
  </details>;
}
