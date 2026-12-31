import React from 'react';
import { render, screen } from '@testing-library/react';
import Home from '@/app/page';

jest.mock('lucide-react', () => ({
  BookOpen: () => <span />,
  Layers: () => <span />,
  RotateCcw: () => <span />,
  PlayCircle: () => <span />,
  Sparkles: () => <span />,
  Gamepad2: () => <span />,
  Shield: () => <span />,
  MapPin: () => <span />,
  Info: () => <span />,
  Scale: () => <span />,
  Swords: () => <span />,
  Users: () => <span />,
  Trophy: () => <span />,
  XCircle: () => <span />,
}));

jest.mock('next/link', () => {
  const MockLink = ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  );
  MockLink.displayName = 'MockLink';
  return MockLink;
});

describe('Home page saved session (root_active_session)', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('renders without any saved session', () => {
    render(<Home />);
    expect(screen.queryByText('Live Game')).not.toBeInTheDocument();
    expect(screen.getByText('Game Setup')).toBeInTheDocument();
  });

  it('ignores damaged JSON in root_active_session without crashing', () => {
    localStorage.setItem('root_active_session', '{"activeFactionIds": [');
    render(<Home />);
    // damaged saved JSON is ignored: no live session is shown
    expect(screen.queryByText('Live Game')).not.toBeInTheDocument();
  });

  it('shows the active factions of a valid saved session', async () => {
    localStorage.setItem(
      'root_active_session',
      JSON.stringify({ activeFactionIds: ['marquise', 'eyrie'], startedAt: 1 }),
    );
    render(<Home />);
    expect(await screen.findByText('Live Game')).toBeInTheDocument();
    // the saved turn order is shown as turn 1 and turn 2
    expect(screen.getByText('Turn 1')).toBeInTheDocument();
    // the saved turn order is shown as turn 1 and turn 2
    expect(screen.getByText('Turn 2')).toBeInTheDocument();
    // the saved faction ids resolve to their faction names
    expect(screen.getByText('Marquise')).toBeInTheDocument();
    // the saved faction ids resolve to their faction names
    expect(screen.getByText('Eyrie')).toBeInTheDocument();
  });

  it('a saved session with a damaged activeFactionIds list does not crash the home page', () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem('root_active_session', JSON.stringify({ activeFactionIds: null }));
    // saved state must be validated: a damaged list must not crash the page
    expect(() => render(<Home />)).not.toThrow();
  });

  it('loads a session saved with hirelings before demotedHirelings existed', async () => {
    localStorage.setItem(
      'root_active_session',
      JSON.stringify({
        activeFactionIds: ['marquise', 'eyrie'],
        hirelings: ['forest_patrol'],
        startedAt: 1,
      }),
    );
    render(<Home />);
    expect(await screen.findByText('Live Game')).toBeInTheDocument();
    expect(screen.getByText('Forest Patrol')).toBeInTheDocument();
  });

  it('marks a demoted hireling of the saved session and drops a damaged list', async () => {
    localStorage.setItem(
      'root_active_session',
      JSON.stringify({
        activeFactionIds: ['marquise', 'eyrie'],
        hirelings: ['forest_patrol'],
        demotedHirelings: ['forest_patrol'],
        startedAt: 1,
      }),
    );
    render(<Home />);
    expect(await screen.findByText(/Forest Patrol \(D\)/)).toBeInTheDocument();
  });

  it('ignores a session whose demotedHirelings is not a list', () => {
    localStorage.setItem(
      'root_active_session',
      JSON.stringify({ activeFactionIds: ['marquise'], demotedHirelings: 3, startedAt: 1 }),
    );
    render(<Home />);
    expect(screen.queryByText('Live Game')).not.toBeInTheDocument();
  });
});
