type FrameTask = (now: number) => void;

const tasks = new Set<FrameTask>();
let raf = 0;

function tick(now: number) {
  raf = 0;
  tasks.forEach((task) => {
    task(now);
  });
  if (tasks.size > 0) {
    raf = window.requestAnimationFrame(tick);
  }
}

/** Registers a callback on the shared requestAnimationFrame loop. */
export function subscribeFrame(task: FrameTask): () => void {
  tasks.add(task);
  if (!raf) raf = window.requestAnimationFrame(tick);
  return () => {
    tasks.delete(task);
  };
}
