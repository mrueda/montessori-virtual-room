import { Component } from "react";
import type { ReactNode } from "react";

export default class ActivityBoundary extends Component<
  { children: ReactNode; onExit: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="activity-page" role="alert">
        <h1>The material could not be opened.</h1>
        <p>
          Your saved arrangement stays on this device. Try loading the activity
          again, or return to the classroom.
        </p>
        <div className="work-controls">
          <button
            className="primary-button"
            onClick={() => window.location.reload()}
          >
            Try loading again
          </button>
          <button className="secondary-button" onClick={this.props.onExit}>
            Back to the classroom
          </button>
        </div>
      </main>
    );
  }
}
