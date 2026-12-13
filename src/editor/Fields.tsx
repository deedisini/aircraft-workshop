import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, RotateCcw } from 'lucide-react';
import { useEditor } from '../stores/editor';
import type { ParameterSpec, Position } from '../schemas/project';

function PlacementStep({
  direction,
  axis,
  spec,
  value,
  disabled,
  onStep,
}: {
  direction: -1 | 1;
  axis: keyof Position;
  spec: ParameterSpec;
  value: number;
  disabled: boolean;
  onStep: () => void;
}) {
  const timer = useRef<number | null>(null);
  const stop = useCallback(() => {
    if (timer.current === null) return;
    window.clearTimeout(timer.current);
    timer.current = null;
    useEditor.getState().endGesture();
  }, []);
  useEffect(() => {
    window.addEventListener('blur', stop);
    return () => {
      window.removeEventListener('blur', stop);
      stop();
    };
  }, [stop]);

  function start() {
    if (timer.current !== null) return;
    onStep();
    const { selectedId, beginGesture } = useEditor.getState();
    beginGesture();
    const snapshot = useEditor.getState().gesture;
    function step(delay: number) {
      const { project, gesture, updateComponent } = useEditor.getState();
      const c = project.components.find((item) => item.id === selectedId);
      if (!c || c.locked || gesture !== snapshot) {
        stop();
        return;
      }
      const next = Number(
        (c.position[axis] + direction * spec.step).toFixed(8),
      );
      const amount = Math.max(spec.min, Math.min(spec.max, next));
      timer.current = window.setTimeout(() => step(75), delay);
      updateComponent(c.id, { position: { ...c.position, [axis]: amount } });
      if (amount === spec.min || amount === spec.max) stop();
    }
    step(350);
  }
  const up = direction > 0;
  const Icon = up ? ChevronUp : ChevronDown;
  const label = `${up ? 'Increase' : 'Decrease'} ${axis.toUpperCase()}`;
  return (
    <button
      className="icon-button placement-step"
      disabled={disabled || value === (up ? spec.max : spec.min)}
      title={`${label} by ${spec.step} m. Hold to repeat.`}
      aria-label={label}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        start();
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onBlur={stop}
      onKeyDown={(event) => {
        if (event.key === ' ' || event.key === 'Enter') {
          event.preventDefault();
          if (!event.repeat) start();
        }
      }}
      onKeyUp={(event) => {
        if (event.key === ' ' || event.key === 'Enter') {
          event.preventDefault();
          stop();
        }
      }}
      onClick={(event) => {
        if (event.detail === 0) {
          start();
          stop();
        }
      }}
    >
      <Icon size={16} />
    </button>
  );
}

export function TextField({
  label,
  value,
  onCommit,
  maxLength = 80,
  disabled = false,
}: {
  label: string;
  value: string;
  onCommit: (value: string) => void;
  maxLength?: number;
  disabled?: boolean;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState('');
  const commit = () => {
    if (draft !== null) {
      const trimmed = draft.trim();
      if (!trimmed) setError('Enter a name. The previous name was kept.');
      else {
        onCommit(trimmed);
        setError('');
      }
      setDraft(null);
    }
  };
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        value={draft ?? value}
        disabled={disabled}
        maxLength={maxLength}
        onChange={(event) => {
          setDraft(event.target.value);
          setError('');
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur();
        }}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && (
        <span id={`${id}-error`} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}

export function NumberField({
  spec,
  value,
  onCommit,
  disabled = false,
  axis,
  resettable = true,
  metric = false,
}: {
  spec: ParameterSpec;
  value: number;
  onCommit: (value: number) => void;
  disabled?: boolean;
  axis?: keyof Position;
  resettable?: boolean;
  metric?: boolean;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState('');
  const begin = useEditor((state) => state.beginGesture);
  const end = useEditor((state) => state.endGesture);
  const display = (n: number) => (metric ? Number(n.toFixed(3)) : n);
  const min = display(spec.min),
    max = display(spec.max);
  const apply = (n: number) =>
    onCommit(Math.min(spec.max, Math.max(spec.min, n)));
  const commit = () => {
    if (draft !== null) {
      const next = Number(draft);
      if (!draft.trim() || !Number.isFinite(next) || next < min || next > max) {
        setError(`Use a value from ${min} to ${max} m. Previous value kept.`);
      } else {
        apply(next);
        setError('');
      }
      setDraft(null);
    }
  };
  return (
    <div className="parameter">
      <div className={axis ? 'parameter-top placement-row' : 'parameter-top'}>
        <label htmlFor={id}>{spec.label}</label>
        <div className="number-wrap">
          <input
            id={id}
            type="number"
            min={min}
            max={max}
            step={metric ? 0.001 : spec.step}
            value={draft ?? display(value)}
            disabled={disabled}
            onChange={(event) => {
              setDraft(event.target.value);
              setError('');
            }}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-error` : undefined}
          />
          <span>m</span>
        </div>
        {axis &&
          ([-1, 1] as const).map((direction) => (
            <PlacementStep
              key={direction}
              direction={direction}
              axis={axis}
              spec={spec}
              value={value}
              disabled={disabled}
              onStep={() => {
                setDraft(null);
                setError('');
              }}
            />
          ))}
        {resettable && (
          <button
            className="icon-button reset-button"
            disabled={
              disabled ||
              display(value) === spec.default ||
              spec.default < min ||
              spec.default > max
            }
            title={`Reset ${spec.label.toLowerCase()}`}
            aria-label={`Reset ${spec.label.toLowerCase()}`}
            onClick={() => {
              onCommit(spec.default);
              setDraft(null);
              setError('');
            }}
          >
            <RotateCcw size={12} />
          </button>
        )}
      </div>
      {!axis && (
        <input
          type="range"
          aria-label={`${spec.label} slider`}
          min={min}
          max={max}
          step={metric ? 0.001 : spec.step}
          value={display(value)}
          disabled={disabled}
          onPointerDown={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            begin();
          }}
          onPointerUp={end}
          onLostPointerCapture={end}
          onPointerCancel={end}
          onBlur={end}
          onKeyDown={(event) => {
            if (
              metric &&
              ['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp'].includes(
                event.key,
              )
            ) {
              event.preventDefault();
              begin();
              const direction =
                event.key === 'ArrowLeft' || event.key === 'ArrowDown' ? -1 : 1;
              apply(
                display(
                  value + direction * spec.step * (event.shiftKey ? 10 : 1),
                ),
              );
              setDraft(null);
              setError('');
              return;
            }
            if (
              [
                'ArrowLeft',
                'ArrowRight',
                'ArrowUp',
                'ArrowDown',
                'Home',
                'End',
                'PageUp',
                'PageDown',
              ].includes(event.key)
            )
              begin();
          }}
          onKeyUp={end}
          onChange={(event) => {
            apply(Number(event.target.value));
            setDraft(null);
            setError('');
          }}
        />
      )}
      {error && (
        <span id={`${id}-error`} className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
