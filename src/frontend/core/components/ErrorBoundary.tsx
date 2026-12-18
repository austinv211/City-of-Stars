import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button } from "@/core/components/ui/button";

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  /** Keeps the cause findable in the console: the screen shows only the message. */
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("A screen failed to draw", error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="flex min-h-[40vh] flex-col items-center justify-center gap-4 p-8 text-center">
          <p className="font-semibold text-destructive">Something went wrong</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            {this.state.error.message}
          </p>
          <Button variant="outline" onClick={() => this.setState({ error: null })}>
            Try again
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}
