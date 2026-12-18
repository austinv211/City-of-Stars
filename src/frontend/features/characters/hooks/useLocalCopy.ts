import { useState } from "react";

/**
 * A value the screen may change ahead of the server, reset whenever the
 * server's value changes. Reset during render, so there's no effect and no
 * extra paint with the old value.
 */
export function useLocalCopy<T>(source: T): [T, (next: T) => void] {
  const [state, setState] = useState({ source, value: source });
  if (!Object.is(state.source, source)) {
    setState({ source, value: source });
    return [source, (value) => setState({ source, value })];
  }
  return [state.value, (value) => setState({ source, value })];
}
