import { Component } from 'react';

/**
 * Error boundary for the optional parts of the page (receiver, games, eggs).
 * If one of them ever fails, it quietly disappears — the explanation and the
 * way home are outside these boundaries and always stay on screen.
 */
export default class Safe extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
