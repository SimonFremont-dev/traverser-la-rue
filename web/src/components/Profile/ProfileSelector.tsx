import { useEffect, useCallback, useState } from 'react';
import { useProfiles } from '../../hooks';
import { Card, Button } from '../common';
import { Profile } from '../../types';

/** Profile selector props */
export interface ProfileSelectorProps {
  onSelect?: (profile: Profile) => void;
  className?: string;
}

/**
 * Component for selecting a profile from the list of available profiles.
 *
 * @example
 * ```tsx
 * <ProfileSelector onSelect={(profile) => console.log(profile)} />
 * ```
 */
export function ProfileSelector({ onSelect, className = '' }: ProfileSelectorProps) {
  const { profiles, selectedId, loadProfiles, selectProfile, getSelectedProfile } = useProfiles();

  const [isLoading, setIsLoading] = useState(true);

  const selectedProfile = getSelectedProfile();

  useEffect(() => {
    const load = async () => {
      try {
        await loadProfiles();
      } catch (err) {
        console.error('Failed to load profiles:', err);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [loadProfiles]);

  const handleSelectProfile = useCallback(
    (profile: Profile) => {
      selectProfile(profile.id);
      if (onSelect) {
        onSelect(profile);
      }
    },
    [selectProfile, onSelect]
  );

  if (isLoading) {
    return (
      <Card className={`p-6 ${className}`} variant="bordered">
        <p className="text-slate-500">Loading profiles...</p>
      </Card>
    );
  }

  if (profiles.length === 0) {
    return (
      <Card className={`p-6 ${className}`} variant="bordered">
        <p className="text-slate-500">No profiles available. Please create a profile first.</p>
      </Card>
    );
  }

  return (
    <Card className={`p-6 ${className}`} variant="bordered">
      <h2 className="text-xl font-semibold text-slate-900 mb-4">Select Profile</h2>

      <div className="space-y-3">
        {profiles.map((profile) => (
          <Button
            key={profile.id}
            onClick={() => handleSelectProfile(profile)}
            variant={selectedId === profile.id ? 'primary' : 'outline'}
            size="md"
            className="w-full justify-start"
          >
            <span className="truncate">{profile.name}</span>
            {selectedId === profile.id && <span className="ml-2 text-primary-500">✓</span>}
          </Button>
        ))}
      </div>

      {selectedProfile && (
        <div className="mt-6 p-4 bg-slate-50 rounded-lg">
          <h3 className="font-medium text-slate-900 mb-2">Selected Profile</h3>
          <p className="text-slate-700">{selectedProfile.name}</p>
          <p className="text-sm text-slate-500">{'No title'}</p>
        </div>
      )}
    </Card>
  );
}

export default ProfileSelector;
