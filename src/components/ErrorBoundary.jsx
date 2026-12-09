import { Component } from 'react';
import { SkipLink } from './SkipLink';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { failed: false };
  }

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) {
      return <><SkipLink /><main className="error-boundary page-width" id="main-content" tabIndex="-1"><p className="kicker">A brief newsroom pause</p><h1 tabIndex="-1">We couldn't bring this page in.</h1><p>Give it another try.</p><button className="button button-primary" type="button" onClick={() => window.location.reload()}>Reload page</button></main></>;
    }
    return this.props.children;
  }
}
