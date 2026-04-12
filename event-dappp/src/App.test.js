import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import App from './App';

// we firstneed to Mock graphql-request
jest.mock('graphql-request', () => ({
  gql: (s) => s,
  request: jest.fn(() => Promise.resolve({ events: [] })), // Return empty data to satisfy React Query
}));

// Mock Privy with ready state set to true
jest.mock('@privy-io/react-auth', () => ({
  PrivyProvider: ({ children }) => <div>{children}</div>,
  usePrivy: () => ({
    ready: true, // This skips the "Initializing Privy..." loading screen
    authenticated: false,
    login: jest.fn(),
    logout: jest.fn(),
    user: null,
  }),
  useWallets: () => ({ wallets: [] }),
}));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false },
  },
});

test('renders the Event DApp welcome message', async () => {
  render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  );

  // Using findByText (async) instead of getByText (sync)
  // This waits up to 1000ms for the element to appear
  const welcomeElement = await screen.findByText(/Welcome to Event DApp/i);
  expect(welcomeElement).toBeInTheDocument();

  const loginButton = screen.getByText(/Login with Privy/i);
  expect(loginButton).toBeInTheDocument();
});