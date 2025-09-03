import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../App';

// Mock the fetch function
const mockFetch = vi.fn();
global.fetch = mockFetch;

describe('App Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Mock successful API responses
    mockFetch.mockImplementation((url) => {
      if (url.includes('/api/deck')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve([
            {
              id: 'test-1',
              name: 'Test Restaurant',
              category: 'food',
              neighborhood: 'Test Neighborhood',
              borough: 'Test Borough',
              shortDesc: 'A test restaurant',
              rating: 4.5,
              priceTier: 2,
              isOpenNow: true,
              tags: ['restaurant', 'casual']
            },
            {
              id: 'test-2',
              name: 'Test Museum',
              category: 'museum',
              neighborhood: 'Test Neighborhood',
              borough: 'Test Borough',
              shortDesc: 'A test museum',
              rating: 4.0,
              priceTier: 3,
              isOpenNow: false,
              tags: ['museum', 'art']
            }
          ])
        });
      }
      
      if (url.includes('/api/shortlist')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve([])
        });
      }
      
      if (url.includes('/api/swipe')) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({ ok: true, likes: [], passes: [] })
        });
      }
      
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({})
      });
    });
  });

  describe('Initial Rendering', () => {
    it('should render the app title', () => {
      render(<App />);
      expect(screen.getByText('TripMuse NYC · Demo')).toBeInTheDocument();
    });

    it('should render category tabs', () => {
      render(<App />);
      expect(screen.getByText('Food & Coffee')).toBeInTheDocument();
      expect(screen.getByText('Museums & Art')).toBeInTheDocument();
      expect(screen.getByText('Parks & Viewpoints')).toBeInTheDocument();
      expect(screen.getByText('Events')).toBeInTheDocument();
    });

    it('should render the shortlist button', () => {
      render(<App />);
      expect(screen.getByText('Shortlist')).toBeInTheDocument();
    });
  });

  describe('API Integration', () => {
    it('should fetch deck data on mount', async () => {
      render(<App />);
      
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/deck?category=food'),
          expect.objectContaining({ credentials: 'include' })
        );
      });
    });

    it('should fetch shortlist data on mount', async () => {
      render(<App />);
      
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/shortlist'),
          expect.objectContaining({ credentials: 'include' })
        );
      });
    });

    it('should handle API errors gracefully', async () => {
      mockFetch.mockImplementation(() => Promise.reject(new Error('API Error')));
      
      render(<App />);
      
      // App should still render without crashing
      expect(screen.getByText('TripMuse NYC · Demo')).toBeInTheDocument();
    });
  });

  describe('Category Switching', () => {
    it('should fetch new data when switching categories', async () => {
      render(<App />);
      
      // Wait for initial load
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/deck?category=food'),
          expect.any(Object)
        );
      });
      
      // Clear mock calls
      mockFetch.mockClear();
      
      // Click on museum tab
      fireEvent.click(screen.getByText('Museums & Art'));
      
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/deck?category=museum'),
          expect.any(Object)
        );
      });
    });
  });

  describe('Swiping Behavior', () => {
    it('should call swipe API when like button is clicked', async () => {
      render(<App />);
      
      // Wait for data to load
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/deck'),
          expect.any(Object)
        );
      });
      
      // Clear mock calls
      mockFetch.mockClear();
      
      // Find and click like button
      const likeButton = screen.getByText('Like');
      fireEvent.click(likeButton);
      
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/swipe'),
          expect.objectContaining({
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: expect.stringContaining('"action":"like"')
          })
        );
      });
    });

    it('should call swipe API when pass button is clicked', async () => {
      render(<App />);
      
      // Wait for data to load
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/deck'),
          expect.any(Object)
        );
      });
      
      // Clear mock calls
      mockFetch.mockClear();
      
      // Find and click pass button
      const passButton = screen.getByText('Pass');
      fireEvent.click(passButton);
      
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/swipe'),
          expect.objectContaining({
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'include',
            body: expect.stringContaining('"action":"pass"')
          })
        );
      });
    });
  });

  describe('Shortlist Functionality', () => {
    it('should open shortlist when button is clicked', async () => {
      render(<App />);
      
      const shortlistButton = screen.getByText('Shortlist');
      fireEvent.click(shortlistButton);
      
      // Should show shortlist title
      expect(screen.getByText('Shortlist')).toBeInTheDocument();
    });

    it('should close shortlist when close button is clicked', async () => {
      render(<App />);
      
      // Open shortlist
      const shortlistButton = screen.getByText('Shortlist');
      fireEvent.click(shortlistButton);
      
      // Should show shortlist
      expect(screen.getByText('Shortlist')).toBeInTheDocument();
      
      // Close shortlist
      const closeButton = screen.getByText('✕');
      fireEvent.click(closeButton);
      
      // Shortlist should be closed (no longer visible)
      expect(screen.queryByText('Shortlist')).not.toBeInTheDocument();
    });
  });

  describe('Info Modal', () => {
    it('should open info modal when info button is clicked', async () => {
      render(<App />);
      
      // Wait for data to load
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/deck'),
          expect.any(Object)
        );
      });
      
      // Find and click info button
      const infoButton = screen.getByText('Info');
      fireEvent.click(infoButton);
      
      // Should show experience name in modal
      expect(screen.getByText('Test Restaurant')).toBeInTheDocument();
    });

    it('should close info modal when close button is clicked', async () => {
      render(<App />);
      
      // Wait for data to load
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/deck'),
          expect.any(Object)
        );
      });
      
      // Open info modal
      const infoButton = screen.getByText('Info');
      fireEvent.click(infoButton);
      
      // Should show modal
      expect(screen.getByText('Test Restaurant')).toBeInTheDocument();
      
      // Close modal
      const closeButton = screen.getByText('✕');
      fireEvent.click(closeButton);
      
      // Modal should be closed
      expect(screen.queryByText('Test Restaurant')).not.toBeInTheDocument();
    });
  });

  describe('Keyboard Navigation', () => {
    it('should handle arrow key navigation', async () => {
      render(<App />);
      
      // Wait for data to load
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/deck'),
          expect.any(Object)
        );
      });
      
      // Clear mock calls
      mockFetch.mockClear();
      
      // Simulate right arrow key (like)
      fireEvent.keyDown(document, { key: 'ArrowRight' });
      
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/swipe'),
          expect.objectContaining({
            body: expect.stringContaining('"action":"like"')
          })
        );
      });
    });

    it('should handle info key navigation', async () => {
      render(<App />);
      
      // Wait for data to load
      await waitFor(() => {
        expect(mockFetch).toHaveBeenCalledWith(
          expect.stringContaining('/api/deck'),
          expect.any(Object)
        );
      });
      
      // Simulate 'i' key (info)
      fireEvent.keyDown(document, { key: 'i' });
      
      // Should show info modal
      expect(screen.getByText('Test Restaurant')).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    it('should handle missing API keys gracefully', async () => {
      // Mock API to return empty results (simulating missing API keys)
      mockFetch.mockImplementation((url) => {
        if (url.includes('/api/deck')) {
          return Promise.resolve({
            ok: true,
            json: () => Promise.resolve([])
          });
        }
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve({})
        });
      });
      
      render(<App />);
      
      // App should still render without crashing
      expect(screen.getByText('TripMuse NYC · Demo')).toBeInTheDocument();
      
      // Should show no cards message
      await waitFor(() => {
        expect(screen.getByText(/No more cards in this category/)).toBeInTheDocument();
      });
    });
  });
});

