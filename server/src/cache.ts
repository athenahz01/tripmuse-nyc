import fs from 'fs/promises';
import path from 'path';

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

interface CacheConfig {
  food: number;
  museum: number;
  park: number;
  event: number;
}

// TTLs in milliseconds
const TTL_CONFIG: CacheConfig = {
  food: 12 * 60 * 60 * 1000,      // 12 hours
  museum: 12 * 60 * 60 * 1000,    // 12 hours
  park: 72 * 60 * 60 * 1000,      // 72 hours
  event: 3 * 60 * 60 * 1000       // 3 hours
};

const CACHE_DIR = path.join(process.cwd(), 'cache');
const CACHE_FILE = path.join(CACHE_DIR, 'fetcher_cache.json');

class FetcherCache {
  private cache: Map<string, CacheEntry<any>> = new Map();
  private initialized = false;

  async init(): Promise<void> {
    if (this.initialized) return;
    
    try {
      // Ensure cache directory exists
      await fs.mkdir(CACHE_DIR, { recursive: true });
      
      // Load existing cache from disk
      try {
        const cacheData = await fs.readFile(CACHE_FILE, 'utf-8');
        const parsed = JSON.parse(cacheData);
        
        // Convert to Map and validate entries
        for (const [key, entry] of Object.entries(parsed)) {
          if (this.isValidEntry(entry)) {
            this.cache.set(key, entry);
          }
        }
      } catch (error) {
        // Cache file doesn't exist or is invalid, start fresh
        console.log('[cache] Starting with fresh cache');
      }
      
      this.initialized = true;
    } catch (error) {
      console.warn('[cache] Failed to initialize cache:', error);
      this.initialized = true; // Continue without cache
    }
  }

  private isValidEntry(entry: any): entry is CacheEntry<any> {
    return entry && 
           typeof entry.timestamp === 'number' && 
           typeof entry.ttl === 'number' && 
           entry.data !== undefined;
  }

  private getCacheKey(fetcher: string, category: string): string {
    return `${fetcher}:${category}`;
  }

  private getTTL(category: string): number {
    return TTL_CONFIG[category as keyof CacheConfig] || TTL_CONFIG.food;
  }

  async get<T>(fetcher: string, category: string): Promise<T | null> {
    await this.init();
    
    const key = this.getCacheKey(fetcher, category);
    const entry = this.cache.get(key);
    
    if (!entry) {
      return null;
    }
    
    const now = Date.now();
    const isExpired = (now - entry.timestamp) > entry.ttl;
    
    if (isExpired) {
      // Remove expired entry
      this.cache.delete(key);
      return null;
    }
    
    return entry.data;
  }

  async set<T>(fetcher: string, category: string, data: T): Promise<void> {
    await this.init();
    
    const key = this.getCacheKey(fetcher, category);
    const ttl = this.getTTL(category);
    
    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      ttl
    };
    
    this.cache.set(key, entry);
    
    // Persist to disk
    try {
      const cacheObject = Object.fromEntries(this.cache);
      await fs.writeFile(CACHE_FILE, JSON.stringify(cacheObject, null, 2));
    } catch (error) {
      console.warn('[cache] Failed to persist cache:', error);
    }
  }

  async isStale(fetcher: string, category: string): Promise<boolean> {
    const entry = await this.get(fetcher, category);
    return entry === null;
  }

  async getLastGood<T>(fetcher: string, category: string): Promise<T | null> {
    await this.init();
    
    const key = this.getCacheKey(fetcher, category);
    const entry = this.cache.get(key);
    
    if (!entry) {
      return null;
    }
    
    // Return last good data even if expired
    return entry.data;
  }

  async clear(): Promise<void> {
    await this.init();
    
    this.cache.clear();
    
    try {
      await fs.unlink(CACHE_FILE);
    } catch (error) {
      // File might not exist
    }
  }

  async getStats(): Promise<{ total: number; expired: number; valid: number }> {
    await this.init();
    
    const now = Date.now();
    let expired = 0;
    let valid = 0;
    
    for (const entry of this.cache.values()) {
      if ((now - entry.timestamp) > entry.ttl) {
        expired++;
      } else {
        valid++;
      }
    }
    
    return {
      total: this.cache.size,
      expired,
      valid
    };
  }
}

// Export singleton instance
export const fetcherCache = new FetcherCache();

// Helper function to get cache key for a fetcher
export function getCacheKey(fetcher: string, category: string): string {
  return `${fetcher}:${category}`;
}

