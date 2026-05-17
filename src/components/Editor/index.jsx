import Toolbar from './Toolbar.jsx';
import CircuitCanvas from './CircuitCanvas.jsx';

export default function Editor() {
  return (
    <div className="flex flex-1 overflow-hidden" style={{ minHeight: 0 }}>
      <Toolbar />
      <CircuitCanvas />
    </div>
  );
}
