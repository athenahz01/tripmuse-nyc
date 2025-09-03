// Test setup file
import { config } from 'dotenv';

// Load environment variables
config();

// Mock environment variables for testing
process.env.SESSION_SECRET = 'test_secret';
process.env.DATABASE_URL = 'file:./test.db';
process.env.FOURSQUARE_API_KEY = '';
process.env.TICKETMASTER_API_KEY = '';
