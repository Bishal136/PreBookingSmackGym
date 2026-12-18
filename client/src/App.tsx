import { BrowserRouter } from 'react-router-dom';
import { AppRouter } from './app/AppRouter';
import { GlobalErrorBoundary } from './app/GlobalErrorBoundary';
import { WaitlistFlowProvider } from './app/WaitlistFlowContext';

export function App() {
  return (
    <GlobalErrorBoundary>
      <BrowserRouter>
        <WaitlistFlowProvider>
          <AppRouter />
        </WaitlistFlowProvider>
      </BrowserRouter>
    </GlobalErrorBoundary>
  );
}

export default App;
