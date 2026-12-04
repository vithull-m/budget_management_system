import { Component } from "react";

class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: "" };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || "Unexpected rendering error",
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="page-container">
          <div className="card">
            <h1 className="card-title">Something went wrong</h1>
            <div className="alert alert-error">{this.state.errorMessage}</div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                localStorage.clear();
                window.location.href = "/login";
              }}
            >
              Reset Session &amp; Reload
            </button>
          </div>
        </main>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
