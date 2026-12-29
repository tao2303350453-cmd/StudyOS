import {
  createContext,
  useContext,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { X } from "lucide-react";
import type { State, Deck, Run } from "./model";
import type { Memory, Event } from "./engine";
export const go = (path: string) => {
  location.hash = path;
};
export type Context = {
  s: State;
  edit: (fn: (s: State) => void) => void;
  d?: Deck;
  mem: Memory;
  log: Event[];
  start: (r: Run) => void;
  toast: (t: string) => void;
};
export const ctx = createContext<Context>(null!);
export const useApp = () => useContext(ctx);
export function saveJson(name: string, data: unknown) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={close}>
      <header>
        <h2>{title}</h2>
        <button className="icon" aria-label="关闭" onClick={close}>
          <X />
        </button>
      </header>
      <div className="stack">{children}</div>
    </dialog>
  );
}
export function Select({
  label,
  value,
  options,
  set,
}: {
  label: string;
  value: string;
  options: readonly string[];
  set: (x: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => set(e.target.value)}>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
    </label>
  );
}
export function Toggle({
  value,
  set,
  label,
}: {
  value: boolean;
  set: (x: boolean) => void;
  label: string;
}) {
  return (
    <label className="toggle">
      <input
        type="checkbox"
        checked={value}
        onChange={(e) => set(e.target.checked)}
      />
      {label}
    </label>
  );
}
export function Field({
  label,
  value,
  set,
  type = "text",
  min,
  max,
  step,
}: {
  label: string;
  value: number | string;
  set: (x: string) => void;
  type?: string;
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <label>
      {label}
      <input
        type={type}
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => set(e.target.value)}
      />
    </label>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
export function Title({
  children,
  actions,
}: {
  children: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header>
      <h1>{children}</h1>
      <div className="row">{actions}</div>
    </header>
  );
}
