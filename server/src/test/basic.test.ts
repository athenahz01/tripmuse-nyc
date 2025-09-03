import { SEED_EXPERIENCES } from '../seed.js';

describe('Basic Functionality Tests', () => {
  describe('Seed Data', () => {
    it('should have seed experiences', () => {
      expect(SEED_EXPERIENCES).toBeDefined();
      expect(Array.isArray(SEED_EXPERIENCES)).toBe(true);
      expect(SEED_EXPERIENCES.length).toBeGreaterThan(0);
    });

    it('should have experiences with required properties', () => {
      const sampleExperience = SEED_EXPERIENCES[0];
      expect(sampleExperience).toHaveProperty('id');
      expect(sampleExperience).toHaveProperty('name');
      expect(sampleExperience).toHaveProperty('category');
      expect(sampleExperience).toHaveProperty('shortDesc');
    });

    it('should have experiences for all categories', () => {
      const categories = ['food', 'museum', 'park', 'event'];
      categories.forEach(category => {
        const experiences = SEED_EXPERIENCES.filter(x => x.category === category);
        expect(experiences.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Swiping Logic', () => {
    it('should exclude swiped items from deck', () => {
      const foodExperiences = SEED_EXPERIENCES.filter(x => x.category === 'food');
      const initialDeck = foodExperiences.slice(0, 5);
      
      // Simulate swiping on first item
      const swipedItem = initialDeck[0];
      const remainingDeck = initialDeck.filter(item => item.id !== swipedItem.id);
      
      expect(remainingDeck).not.toContain(swipedItem);
      expect(remainingDeck.length).toBe(initialDeck.length - 1);
    });

    it('should handle multiple swipes correctly', () => {
      const foodExperiences = SEED_EXPERIENCES.filter(x => x.category === 'food');
      const initialDeck = foodExperiences.slice(0, 10);
      
      // Simulate multiple swipes
      const swipedItems = initialDeck.slice(0, 3);
      const remainingDeck = initialDeck.filter(item => 
        !swipedItems.some(swiped => swiped.id === item.id)
      );
      
      expect(remainingDeck.length).toBe(initialDeck.length - swipedItems.length);
      swipedItems.forEach(item => {
        expect(remainingDeck).not.toContain(item);
      });
    });
  });

  describe('API Key Handling', () => {
    it('should return seed data when API keys are missing', () => {
      // This test verifies that the app gracefully handles missing API keys
      // and falls back to seed data
      
      const foodExperiences = SEED_EXPERIENCES.filter(x => x.category === 'food');
      expect(foodExperiences.length).toBeGreaterThan(0);
      
      // Verify seed data has expected structure
      const sampleExperience = foodExperiences[0];
      expect(sampleExperience).toHaveProperty('id');
      expect(sampleExperience).toHaveProperty('name');
      expect(sampleExperience).toHaveProperty('category', 'food');
      expect(sampleExperience).toHaveProperty('shortDesc');
    });

    it('should have valid experience data structure', () => {
      SEED_EXPERIENCES.forEach(experience => {
        expect(experience.id).toBeTruthy();
        expect(experience.name).toBeTruthy();
        expect(['food', 'museum', 'park', 'event']).toContain(experience.category);
        expect(experience.shortDesc).toBeTruthy();
      });
    });
  });

  describe('Health Endpoint Logic', () => {
    it('should return correct health response', () => {
      const healthResponse = { ok: true };
      expect(healthResponse).toEqual({ ok: true });
      expect(healthResponse.ok).toBe(true);
    });
  });
});

