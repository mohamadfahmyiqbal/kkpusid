import React from "react";

/**
 * Error boundary for lazy-loaded landing sections.
 * Shows a minimal fallback instead of crashing the whole page.
 */
class SectionErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("LandingPage section error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="py-5 text-center text-white-50">
          <p>Bagian ini gagal dimuat.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

export default SectionErrorBoundary;