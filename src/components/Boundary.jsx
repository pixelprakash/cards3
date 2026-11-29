import { Component } from "react";

// If a screen fails to draw, or its code cannot be fetched, the participant gets a way back and never a blank page.
// Their answers are in the browser's storage, so reloading carries on from where they were.
export default class Boundary extends Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error("[screen]", error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section className="screen crashed" aria-labelledby="q">
        <div className="body" role="alert">
          <h1 id="q" className="q">This page didn’t load</h1>
          <p className="hint">Your answers are kept on this device. Check your connection, then reload to carry on from where you were.</p>
          <p className="crashed-actions">
            <button type="button" className="btn primary" onClick={() => location.reload()}>Reload</button>
            <button type="button" className="linklike" onClick={() => { location.hash = "#/"; location.reload(); }}>Go to the start page</button>
          </p>
        </div>
      </section>
    );
  }
}
