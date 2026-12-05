import React, { useState } from 'react';
import { useProfiles } from '../../hooks';
import { Input, Button, Modal } from '../common';
import { ProfileFormValues } from '../../types';

/** Profile creator props */
export interface ProfileCreatorProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (profileId: number) => void;
}

/**
 * Component for creating a new profile.
 * Uses a modal form for profile creation.
 *
 * @example
 * ```tsx
 * const [isOpen, setIsOpen] = useState(false);
 *
 * <ProfileCreator
 *   isOpen={isOpen}
 *   onClose={() => setIsOpen(false)}
 *   onSuccess={(id) => selectProfile(id)}
 * />
 *
 * <Button onClick={() => setIsOpen(true)}>Create Profile</Button>
 * ```
 */
export function ProfileCreator({ isOpen, onClose, onSuccess }: ProfileCreatorProps) {
  const { createProfile } = useProfiles();
  const [formData, setFormData] = useState<ProfileFormValues>({
    name: '',
    email: '',
  });
  const [errors, setErrors] = useState<Partial<ProfileFormValues>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (field: keyof ProfileFormValues, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error when user types
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
  };

  const validate = (): boolean => {
    const newErrors: Partial<ProfileFormValues> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
    }

    if (!formData.email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setIsSubmitting(true);

    try {
      const profile = await createProfile(formData);
      onSuccess?.(profile.id);
      onClose();
      setFormData({ name: '', email: '' });
    } catch (error) {
      console.error('Failed to create profile:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create New Profile" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Name"
          value={formData.name}
          onChange={(e) => handleChange('name', e.target.value)}
          error={errors.name}
          placeholder="Enter your name"
          required
        />

        <Input
          label="Email"
          type="email"
          value={formData.email}
          onChange={(e) => handleChange('email', e.target.value)}
          error={errors.email}
          placeholder="Enter your email"
          required
        />

        <div className="flex items-center justify-end gap-3 pt-4">
          <Button variant="secondary" type="button" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" isLoading={isSubmitting}>
            Create Profile
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export default ProfileCreator;
