import { useSyncExternalStore, type ReactNode } from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { LockKeyhole, RotateCcw, UnlockKeyhole, X } from 'lucide-react';
import { useLayout } from '../stores/layout';
import { Hierarchy } from './Hierarchy';
import { Properties } from './Properties';
import type { View } from '../geometry/aircraft';

function subscribe(callback: () => void) {
  const query = window.matchMedia('(min-width: 901px)');
  query.addEventListener('change', callback);
  return () => query.removeEventListener('change', callback);
}
const desktopSnapshot = () => window.matchMedia('(min-width: 901px)').matches;

function Split({
  id,
  orientation = 'horizontal',
  children,
  className,
}: {
  id: string;
  orientation?: 'horizontal' | 'vertical';
  children: ReactNode;
  className?: string;
}) {
  const { layouts, locked, epoch, remember } = useLayout();
  return (
    <Group
      key={`${id}-${epoch}`}
      id={id}
      className={className}
      orientation={orientation}
      disabled={locked}
      defaultLayout={layouts[id]}
      resizeTargetMinimumSize={{ coarse: 44, fine: 12 }}
      onLayoutChanged={(layout, meta) => {
        if (meta.isUserInteraction)
          remember(id, meta.requestedLayout ?? layout);
      }}
    >
      {children}
    </Group>
  );
}

function Divider({ label }: { label: string }) {
  const locked = useLayout((state) => state.locked);
  return (
    <Separator
      className="resize-divider"
      disabled={locked}
      aria-label={label}
      title={
        locked
          ? 'Unlock the layout to resize.'
          : `${label}. Drag or use arrow keys.`
      }
    >
      <span />
    </Separator>
  );
}

export function LayoutControls() {
  const { locked, toggleLock, reset, warning, dismissWarning } = useLayout();
  return (
    <>
      <div className="layout-controls" aria-label="Workspace layout">
        <button
          aria-pressed={locked}
          onClick={toggleLock}
          title="Prevent accidental resizing"
        >
          {locked ? <LockKeyhole size={13} /> : <UnlockKeyhole size={13} />}
          {locked ? 'Unlock layout' : 'Lock layout'}
        </button>
        <button
          onClick={reset}
          title="Restore default sidebar and viewport sizes"
        >
          <RotateCcw size={13} /> Reset layout
        </button>
      </div>
      {warning && (
        <div className="layout-warning" role="status">
          {warning}
          <button
            className="icon-button"
            aria-label="Dismiss layout notice"
            onClick={dismissWarning}
          >
            <X size={14} />
          </button>
        </div>
      )}
    </>
  );
}

export function ResizableWorkspace({
  children,
  leftOpen,
  rightOpen,
  busy,
}: {
  children: ReactNode;
  leftOpen: boolean;
  rightOpen: boolean;
  busy: boolean;
}) {
  const desktop = useSyncExternalStore(subscribe, desktopSnapshot);
  if (!desktop)
    return (
      <div
        className={`workspace ${!leftOpen ? 'left-collapsed' : ''} ${!rightOpen ? 'right-collapsed' : ''}`}
        aria-busy={busy}
        inert={busy}
      >
        {leftOpen && <Hierarchy />}
        {children}
        {rightOpen && <Properties />}
      </div>
    );
  return (
    <div className="resizable-workspace" aria-busy={busy} inert={busy}>
      <Split
        id={`workspace-${Number(leftOpen)}${Number(rightOpen)}`}
        className="workspace-split"
      >
        {leftOpen && (
          <>
            <Panel
              id="assembly"
              minSize="220px"
              maxSize="36%"
              defaultSize="18%"
            >
              <Hierarchy />
            </Panel>
            <Divider label="Resize assembly sidebar" />
          </>
        )}
        <Panel id="canvas" minSize="360px">
          {children}
        </Panel>
        {rightOpen && (
          <>
            <Divider label="Resize properties sidebar" />
            <Panel
              id="properties"
              minSize="260px"
              maxSize="40%"
              defaultSize="22%"
            >
              <Properties />
            </Panel>
          </>
        )}
      </Split>
    </div>
  );
}

export function ResizableViews({
  maximized,
  renderView,
}: {
  maximized: View | null;
  renderView: (view: View) => ReactNode;
}) {
  return (
    <div className={`resizable-views ${maximized ? 'single-view' : ''}`}>
      {maximized ? (
        renderView(maximized)
      ) : (
        <Split id="view-rows" orientation="vertical" className="view-rows">
          <Panel id="upper" minSize="130px" defaultSize="50%">
            <Split id="view-upper" className="view-pair">
              <Panel id="top" minSize="135px">
                {renderView('top')}
              </Panel>
              <Divider label="Resize top and front views" />
              <Panel id="front" minSize="135px">
                {renderView('front')}
              </Panel>
            </Split>
          </Panel>
          <Divider label="Resize viewport rows" />
          <Panel id="lower" minSize="130px" defaultSize="50%">
            <Split id="view-lower" className="view-pair">
              <Panel id="side" minSize="135px">
                {renderView('side')}
              </Panel>
              <Divider label="Resize side and bottom views" />
              <Panel id="bottom" minSize="135px">
                {renderView('bottom')}
              </Panel>
            </Split>
          </Panel>
        </Split>
      )}
    </div>
  );
}
