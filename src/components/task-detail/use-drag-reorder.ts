import {
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  useRef,
  useState,
} from "react";

type Drag = { from: number; over: number; dy: number; height: number };

/**
 * Reorders a vertical list: drag a row's handle (mouse or touch) or press the
 * arrow keys on it. The rows follow the pointer and the ones in between make
 * room; `onMove` fires once, on drop.
 */
export function useDragReorder(
  count: number,
  onMove: (from: number, to: number) => void,
) {
  const [drag, setDrag] = useState<Drag | null>(null);
  // The latest drag, readable by handlers that run before the next render.
  const live = useRef<Drag | null>(null);
  const rows = useRef<(HTMLElement | null)[]>([]);
  const origin = useRef({ y: 0, centers: [] as number[] });

  function update(next: Drag | null) {
    live.current = next;
    setDrag(next);
  }

  function handleProps(index: number) {
    return {
      onPointerDown(e: PointerEvent<HTMLElement>) {
        if (e.button !== 0) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        const centers = rows.current.map((row) => {
          const box = row?.getBoundingClientRect();
          return box ? box.top + box.height / 2 : 0;
        });
        origin.current = { y: e.clientY, centers };
        update({
          from: index,
          over: index,
          dy: 0,
          height: rows.current[index]?.offsetHeight ?? 0,
        });
      },
      onPointerMove(e: PointerEvent<HTMLElement>) {
        const current = live.current;
        if (!current) return;
        const dy = e.clientY - origin.current.y;
        const centre = origin.current.centers[current.from] + dy;
        // The row whose slot is closest to where the dragged one now sits.
        const over = origin.current.centers.reduce(
          (best, c, i) =>
            Math.abs(c - centre) <
            Math.abs(origin.current.centers[best] - centre)
              ? i
              : best,
          current.from,
        );
        update({ ...current, over, dy });
      },
      onPointerUp() {
        const current = live.current;
        update(null);
        if (current && current.over !== current.from) {
          onMove(current.from, current.over);
        }
      },
      onPointerCancel() {
        update(null);
      },
      onKeyDown(e: KeyboardEvent<HTMLElement>) {
        const step = e.key === "ArrowUp" ? -1 : e.key === "ArrowDown" ? 1 : 0;
        if (!step || index + step < 0 || index + step >= count) return;
        e.preventDefault();
        onMove(index, index + step);
      },
    };
  }

  /** Where row `index` sits while a drag is on: the dragged one follows the pointer. */
  function rowProps(index: number) {
    let style: CSSProperties | undefined;
    if (drag) {
      const { from, over, dy, height } = drag;
      let shift = 0;
      if (index === from) shift = dy;
      else if (from < over && index > from && index <= over) shift = -height;
      else if (from > over && index >= over && index < from) shift = height;
      style = { transform: `translateY(${shift}px)` };
    }
    return {
      ref: (el: HTMLElement | null) => {
        rows.current[index] = el;
      },
      style,
      dragging: drag?.from === index,
      // Rows only glide while a drag is on, so the drop doesn't animate.
      gliding: drag !== null && drag.from !== index,
    };
  }

  return { handleProps, rowProps };
}
