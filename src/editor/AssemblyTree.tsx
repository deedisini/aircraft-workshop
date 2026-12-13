import {
  createContext,
  useContext,
  useState,
  type ReactNode,
  type CSSProperties,
} from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  closestCenter,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type KeyboardCoordinateGetter,
  type Over,
} from '@dnd-kit/core';
import {
  Box,
  Eye,
  EyeOff,
  GripVertical,
  LockKeyhole,
  UnlockKeyhole,
} from 'lucide-react';
import { useEditor, subtreeIds } from '../stores/editor';
import { moveAssembly, type DropPlacement } from '../stores/organization';
import type { AircraftComponent } from '../schemas/project';

const InvalidDrop = createContext(false);

const collision: CollisionDetection = (args) => {
  if (!args.pointerCoordinates) return closestCenter(args);
  const hits = pointerWithin(args);
  const hit = hits[0];
  if (!hit) return [];
  const rect = args.droppableRects.get(hit.id);
  const { target, placement } = hit.data?.droppableContainer.data.current ?? {};
  if (!rect || !target || placement !== 'inside') return hits;
  // Widen the insertion targets into the edges of each row.
  const offset = (args.pointerCoordinates.y - rect.top) / rect.height;
  if (offset < 0.23) return [{ id: 'before:' + target }];
  if (offset > 0.77) return [{ id: 'after:' + target }];
  return hits;
};

const keyboardMove: KeyboardCoordinateGetter = (
  event,
  { currentCoordinates, context },
) => {
  const { collisionRect, droppableRects } = context;
  if (!collisionRect || !['ArrowUp', 'ArrowDown'].includes(event.code)) return;
  event.preventDefault();
  const direction = event.code === 'ArrowUp' ? -1 : 1;
  const center = collisionRect.top + collisionRect.height / 2;
  const distances = [...droppableRects]
    .filter(
      ([id]) =>
        context.droppableContainers.get(id)?.data.current?.target !==
        context.active?.id,
    )
    .map(([, rect]) => direction * (rect.top + rect.height / 2 - center))
    .filter((distance) => distance > 1);
  if (distances.length)
    return {
      ...currentCoordinates,
      y: currentCoordinates.y + direction * Math.min(...distances),
    };
};

function destination(over: Over) {
  const { target, placement } = over.data.current ?? {};
  if (
    (target !== null && typeof target !== 'string') ||
    !['inside', 'before', 'after'].includes(placement)
  )
    throw new Error('Invalid drop destination.');
  return {
    target: target as string | null,
    placement: placement as DropPlacement,
  };
}

function DropZone({
  target,
  placement,
  children,
  activeId,
}: {
  target: string | null;
  placement: DropPlacement;
  children?: ReactNode;
  activeId: string | null;
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `${placement}:${target ?? 'root'}`,
    data: { target, placement },
  });
  const valid = !useContext(InvalidDrop);
  return (
    <div
      ref={setNodeRef}
      data-drop-target={target ?? 'root'}
      data-placement={placement}
      className={`drop-zone drop-${placement} ${isOver ? (valid ? 'drop-over' : 'drop-invalid') : ''} ${activeId ? 'drag-active' : ''}`}
    >
      {children}
    </div>
  );
}

function AssemblyRow({
  component,
  depth,
  activeId,
}: {
  component: AircraftComponent;
  depth: number;
  activeId: string | null;
}) {
  const { project, selectedId, select, updateComponent } = useEditor();
  const ids = subtreeIds(project, component.id);
  const locked = project.components.some(
    (item) => ids.has(item.id) && item.locked,
  );
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } =
    useDraggable({ id: component.id, disabled: locked });
  return (
    <li>
      <DropZone target={component.id} placement="before" activeId={activeId} />
      <DropZone target={component.id} placement="inside" activeId={activeId}>
        <div
          ref={setNodeRef}
          data-assembly-id={component.id}
          className={`component-row ${selectedId === component.id ? 'selected' : ''} ${isDragging ? 'dragging' : ''}`}
          style={{ marginLeft: Math.min(depth, 5) * 10 }}
        >
          <button
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            className="icon-button drag-handle"
            disabled={locked}
            aria-label={`Move ${component.name}`}
            title="Drag to organize. Space to pick up, arrows to move, Space to drop, Escape to cancel."
          >
            <GripVertical size={14} />
          </button>
          <button
            className="component-select"
            onClick={() => select(component.id)}
            aria-pressed={selectedId === component.id}
            title={`${component.name} · ${component.kind}`}
          >
            <Box size={14} />
            <span>{component.name}</span>
          </button>
          <button
            className="icon-button"
            disabled={component.locked}
            onClick={() =>
              updateComponent(component.id, { visible: !component.visible })
            }
            aria-label={`${component.visible ? 'Hide' : 'Show'} ${component.name}`}
            title={`${component.visible ? 'Hide' : 'Show'} assembly`}
          >
            {component.visible ? <Eye size={13} /> : <EyeOff size={13} />}
          </button>
          <button
            className={`icon-button ${component.locked ? 'is-locked' : ''}`}
            onClick={() =>
              updateComponent(component.id, { locked: !component.locked })
            }
            aria-label={`${component.locked ? 'Unlock' : 'Lock'} ${component.name}`}
            title={component.locked ? 'Unlock component' : 'Lock component'}
          >
            {component.locked ? (
              <LockKeyhole size={12} />
            ) : (
              <UnlockKeyhole size={12} />
            )}
          </button>
        </div>
      </DropZone>
      {project.components.some((item) => item.parentId === component.id) && (
        <ul
          style={
            { '--indent': Math.min(depth, 4) * 10 + 5 + 'px' } as CSSProperties
          }
        >
          {project.components
            .filter((item) => item.parentId === component.id)
            .map((child) => (
              <AssemblyRow
                key={child.id}
                component={child}
                depth={depth + 1}
                activeId={activeId}
              />
            ))}
        </ul>
      )}
      <DropZone target={component.id} placement="after" activeId={activeId} />
    </li>
  );
}

export function AssemblyTree() {
  const { project, moveComponent } = useEditor();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pointerDrag, setPointerDrag] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [feedback, setFeedback] = useState(
    'Drag a grip to reorder. Drop on a row to attach.',
  );
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: keyboardMove }),
  );
  const nameOf = (id: unknown) =>
    project.components.find((item) => item.id === id)?.name ?? 'component';
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      accessibility={{
        screenReaderInstructions: {
          draggable:
            'Press Space to pick up a branch. Use Up or Down to choose a destination, Space to drop, or Escape to cancel.',
        },
        announcements: {
          onDragStart: ({ active }) => 'Picked up ' + nameOf(active.id),
          onDragOver: () => undefined,
          onDragEnd: () => undefined,
          onDragCancel: () => 'Move cancelled.',
        },
      }}
      onDragStart={({ active, activatorEvent }) => {
        setPointerDrag(activatorEvent instanceof PointerEvent);
        useEditor.getState().select(String(active.id));
        setActiveId(String(active.id));
        setFeedback('Drop between rows to reorder, or on a row to attach.');
      }}
      onDragOver={({ over, active }) => {
        setInvalid(false);
        if (!over) {
          setFeedback('Release outside the tree to cancel.');
          return;
        }
        const { target, placement } = destination(over);
        if (target === active.id) {
          setFeedback('Choose a different row or gap.');
          return;
        }
        try {
          moveAssembly(project, String(active.id), target, placement);
          const action =
            placement === 'inside' ? 'Attach to' : 'Place ' + placement;
          setFeedback(
            target ? action + ' ' + nameOf(target) : 'Move to aircraft root',
          );
        } catch (error) {
          setInvalid(true);
          setFeedback(
            error instanceof Error
              ? error.message
              : 'This destination is unavailable.',
          );
        }
      }}
      onDragCancel={() => {
        setActiveId(null);
        setFeedback('Move cancelled.');
      }}
      onDragEnd={({ active, over }) => {
        setActiveId(null);
        if (over) {
          const { target, placement } = destination(over);
          const previous = useEditor.getState().project;
          moveComponent(String(active.id), target, placement);
          const next = useEditor.getState();
          setFeedback(
            next.error ??
              (next.project === previous
                ? 'Assembly unchanged.'
                : 'Assembly moved. Undo restores the previous order.'),
          );
        } else setFeedback('No destination selected. Assembly unchanged.');
      }}
    >
      <InvalidDrop value={invalid}>
        <div className="assembly-scroll">
          <DropZone target={null} placement="inside" activeId={activeId}>
            <div className="root-drop-label">Aircraft root</div>
          </DropZone>
          <ul className="component-tree">
            {project.components
              .filter((item) => item.parentId === null)
              .map((component) => (
                <AssemblyRow
                  key={component.id}
                  component={component}
                  depth={0}
                  activeId={activeId}
                />
              ))}
          </ul>
        </div>
      </InvalidDrop>
      <p className="organize-hint" role="status">
        {feedback}
      </p>
      <DragOverlay dropAnimation={null}>
        {activeId && pointerDrag && (
          <div className="assembly-drag-preview">
            <GripVertical size={14} />
            {nameOf(activeId)}
          </div>
        )}
      </DragOverlay>
    </DndContext>
  );
}
