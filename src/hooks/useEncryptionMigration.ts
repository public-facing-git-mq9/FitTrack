import { useEffect, useState } from 'react';
import { migrateAllEncryptedData, isMigrationComplete } from '@/lib/encryptionMigration';

export function useEncryptionMigration() {
  const [isMigrating, setIsMigrating] = useState(false);
  const [migrationComplete, setMigrationComplete] = useState(isMigrationComplete());

  useEffect(() => {
    // Only run migration once and if not already complete
    if (migrationComplete || isMigrating) return;

    async function runMigration() {
      setIsMigrating(true);
      
      try {
        const result = await migrateAllEncryptedData();
        
        if (result.success) {
          console.log('Encryption migration completed successfully');
          setMigrationComplete(true);
        } else {
          console.error('Encryption migration failed:', result.error);
        }
      } catch (error) {
        console.error('Encryption migration error:', error);
      } finally {
        setIsMigrating(false);
      }
    }

    // Run migration after a short delay to not block initial render
    const timer = setTimeout(runMigration, 1000);
    return () => clearTimeout(timer);
  }, [migrationComplete, isMigrating]);

  return {
    isMigrating,
    migrationComplete
  };
}
