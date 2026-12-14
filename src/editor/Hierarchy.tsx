import { useState } from 'react';
import {
  ArrowUp,
  ArrowDown,
  CornerUpLeft,
  Copy,
  Layers,
  Plus,
  Trash2,
} from 'lucide-react';
import { useEditor, subtreeIds } from '../stores/editor';
import type { ComponentKind } from '../schemas/project';
import { AssemblyTree } from './AssemblyTree';
import { ConfirmDialog } from './ConfirmDialog';

export function Hierarchy() {
  const {
    project,
    selectedId,
    addComponent,
    removeComponent,
    duplicateComponent,
    moveComponent,
  } = useEditor();
  const [kind, setKind] = useState<ComponentKind>('wing');
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const selection = project.components.find((item) => item.id === selectedId);
  const selectedTree = selectedId
    ? subtreeIds(project, selectedId)
    : new Set<string>();
  const locked = project.components.some(
    (item) => selectedTree.has(item.id) && item.locked,
  );
  const siblings = project.components.filter(
    (item) => item.parentId === selection?.parentId,
  );
  const index = siblings.findIndex((item) => item.id === selectedId);
  return (
    <aside className="panel hierarchy-panel" aria-label="Component hierarchy">
      <div className="panel-heading">
        <span>
          <Layers size={15} /> Assembly
        </span>
        <span className="count">{project.components.length}</span>
      </div>
      {project.components.length > 0 && <AssemblyTree key={project.id} />}
      {!project.components.length && (
        <p className="empty-hint">
          Your assembly is empty. Add a fuselage to begin.
        </p>
      )}
      <div className="assembly-actions">
        <button
          className="icon-button"
          aria-label="Move selected up"
          title="Move selected assembly up"
          disabled={locked || index <= 0}
          onClick={() =>
            selectedId &&
            moveComponent(selectedId, siblings[index - 1].id, 'before')
          }
        >
          <ArrowUp size={14} />
        </button>
        <button
          className="icon-button"
          aria-label="Move selected down"
          title="Move selected assembly down"
          disabled={locked || index < 0 || index === siblings.length - 1}
          onClick={() =>
            selectedId &&
            moveComponent(selectedId, siblings[index + 1].id, 'after')
          }
        >
          <ArrowDown size={14} />
        </button>
        <button
          className="icon-button"
          aria-label="Move selected to aircraft root"
          title="Detach to aircraft root, keeping position"
          disabled={locked || !selection?.parentId}
          onClick={() =>
            selectedId && moveComponent(selectedId, null, 'inside')
          }
        >
          <CornerUpLeft size={14} />
        </button>
      </div>
      <div className="assembly-actions">
        <button
          disabled={
            !selection ||
            locked ||
            project.components.length + selectedTree.size > 256
          }
          onClick={() => selectedId && duplicateComponent(selectedId)}
          title="Duplicate selected component and its children"
        >
          <Copy size={14} /> Duplicate
        </button>
        <button
          className="icon-button danger"
          disabled={!selection || locked}
          aria-label="Delete selected assembly"
          title="Delete selected component and its children (undo available)"
          onClick={() => selectedId && setPendingDelete(selectedId)}
        >
          <Trash2 size={14} />
        </button>
      </div>
      {pendingDelete && selection && (
        <ConfirmDialog
          title="Delete selected assembly?"
          description={`“${selection.name}” and its ${selectedTree.size - 1} child component(s) will be removed from the aircraft. You can still undo this edit.`}
          confirmLabel="Delete assembly"
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => {
            removeComponent(pendingDelete);
            setPendingDelete(null);
          }}
        />
      )}
      <div className="add-component">
        <label htmlFor="component-kind">Add a component</label>
        <div className="inline-controls">
          <select
            id="component-kind"
            value={kind}
            onChange={(event) => setKind(event.target.value as ComponentKind)}
          >
            <option value="fuselage">Fuselage</option>
            <option value="cockpit">Cockpit</option>
            <option value="wing">Wing / horizontal tail</option>
            <option value="fin">Vertical fin</option>
          </select>
          <button
            className="icon-button"
            aria-label="Add component"
            disabled={project.components.length >= 256}
            onClick={() => addComponent(kind)}
          >
            <Plus size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
}
