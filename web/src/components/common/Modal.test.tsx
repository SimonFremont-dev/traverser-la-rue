/**
 * Modal Component Tests
 * Test the reusable Modal component
 */

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Modal } from './Modal';

// Mock for createPortal since we're testing in jsdom
vi.mock('react-dom', async () => {
  const actual = await vi.importActual('react-dom');
  return {
    ...actual,
    createPortal: (children: React.ReactNode) => children,
  };
});

describe('Modal Component', () => {
  describe('Basic Rendering', () => {
    it('should not render when isOpen is false', () => {
      render(
        <Modal isOpen={false} onClose={() => {}}>
          Modal content
        </Modal>
      );

      const modal = screen.queryByRole('dialog');
      expect(modal).not.toBeInTheDocument();
    });

    it('should render when isOpen is true', () => {
      render(
        <Modal isOpen={true} onClose={() => {}}>
          Modal content
        </Modal>
      );

      const modal = screen.getByRole('dialog');
      expect(modal).toBeInTheDocument();
    });

    it('should render children content', () => {
      render(
        <Modal isOpen={true} onClose={() => {}}>
          <p>Test content</p>
        </Modal>
      );

      const content = screen.getByText('Test content');
      expect(content).toBeInTheDocument();
    });
  });

  describe('Title', () => {
    it('should render title when provided', () => {
      render(
        <Modal isOpen={true} onClose={() => {}} title="Test Title">
          Content
        </Modal>
      );

      const title = screen.getByText('Test Title');
      expect(title).toBeInTheDocument();
      expect(title).toHaveClass('text-xl');
    });

    it('should not render title when not provided', () => {
      render(
        <Modal isOpen={true} onClose={() => {}}>
          Content
        </Modal>
      );

      const title = screen.queryByRole('heading');
      expect(title).not.toBeInTheDocument();
    });
  });

  describe('Close Button', () => {
    it('should render close button by default', () => {
      render(
        <Modal isOpen={true} onClose={() => {}}>
          Content
        </Modal>
      );

      const closeButton = screen.getByRole('button', { name: /close/i });
      expect(closeButton).toBeInTheDocument();
    });

    it('should not render close button when showCloseButton is false', () => {
      render(
        <Modal isOpen={true} onClose={() => {}} showCloseButton={false}>
          Content
        </Modal>
      );

      const closeButton = screen.queryByRole('button', { name: /close/i });
      expect(closeButton).not.toBeInTheDocument();
    });

    it('should call onClose when close button is clicked', async () => {
      const handleClose = vi.fn();
      render(
        <Modal isOpen={true} onClose={handleClose}>
          Content
        </Modal>
      );

      const closeButton = screen.getByRole('button', { name: /close/i });
      await fireEvent.click(closeButton);

      expect(handleClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('Backdrop', () => {
    it('should render backdrop', () => {
      render(
        <Modal isOpen={true} onClose={() => {}}>
          Content
        </Modal>
      );

      const backdrop = screen.getByRole('dialog').previousElementSibling;
      expect(backdrop).toBeInTheDocument();
      expect(backdrop).toHaveClass('bg-black/50');
    });

    it('should call onClose when the overlay backdrop area is clicked and closeOnBackdrop is true', async () => {
      const handleClose = vi.fn();
      render(
        <Modal isOpen={true} onClose={handleClose} closeOnBackdrop={true}>
          Content
        </Modal>
      );

      // The click handler is on the outer overlay and requires target === currentTarget
      const overlay = screen.getByRole('dialog').parentElement as HTMLElement;
      await fireEvent.click(overlay);

      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it('should not call onClose when the overlay is clicked and closeOnBackdrop is false', async () => {
      const handleClose = vi.fn();
      render(
        <Modal isOpen={true} onClose={handleClose} closeOnBackdrop={false}>
          Content
        </Modal>
      );

      const overlay = screen.getByRole('dialog').parentElement as HTMLElement;
      await fireEvent.click(overlay);

      expect(handleClose).not.toHaveBeenCalled();
    });

    it('should not call onClose when modal content is clicked', async () => {
      const handleClose = vi.fn();
      render(
        <Modal isOpen={true} onClose={handleClose} closeOnBackdrop={true}>
          <div data-testid="modal-content">Content</div>
        </Modal>
      );

      const content = screen.getByTestId('modal-content');
      await fireEvent.click(content);

      expect(handleClose).not.toHaveBeenCalled();
    });
  });

  describe('Escape Key', () => {
    beforeEach(() => {
      // Mock keyboard events
      window.addEventListener = vi.fn();
      window.removeEventListener = vi.fn();
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should call onClose when Escape key is pressed and closeOnEscape is true', () => {
      const handleClose = vi.fn();
      const { rerender } = render(
        <Modal isOpen={false} onClose={handleClose} closeOnEscape={true}>
          Content
        </Modal>
      );

      // Simulate opening modal
      rerender(
        <Modal isOpen={true} onClose={handleClose} closeOnEscape={true}>
          Content
        </Modal>
      );

      // Simulate Escape key
      const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape' });
      document.dispatchEvent(escapeEvent);

      expect(handleClose).toHaveBeenCalledTimes(1);
    });

    it('should not call onClose when Escape key is pressed and closeOnEscape is false', () => {
      const handleClose = vi.fn();
      render(
        <Modal isOpen={true} onClose={handleClose} closeOnEscape={false}>
          Content
        </Modal>
      );

      const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape' });
      document.dispatchEvent(escapeEvent);

      expect(handleClose).not.toHaveBeenCalled();
    });

    it('should not call onClose for other keys', () => {
      const handleClose = vi.fn();
      render(
        <Modal isOpen={true} onClose={handleClose} closeOnEscape={true}>
          Content
        </Modal>
      );

      const enterEvent = new KeyboardEvent('keydown', { key: 'Enter' });
      document.dispatchEvent(enterEvent);

      expect(handleClose).not.toHaveBeenCalled();
    });
  });

  describe('Sizes', () => {
    const sizes = ['sm', 'md', 'lg', 'xl', 'full'] as const;
    const sizeClasses: Record<(typeof sizes)[number], string> = {
      sm: 'max-w-sm',
      md: 'max-w-md',
      lg: 'max-w-lg',
      xl: 'max-w-xl',
      full: 'max-w-4xl',
    };

    sizes.forEach((size) => {
      it(`should render with ${size} size`, () => {
        render(
          <Modal isOpen={true} onClose={() => {}} size={size}>
            Content
          </Modal>
        );

        const modal = screen.getByRole('dialog');
        expect(modal).toHaveClass(sizeClasses[size]);
      });
    });

    it('should default to md size', () => {
      render(
        <Modal isOpen={true} onClose={() => {}}>
          Content
        </Modal>
      );

      const modal = screen.getByRole('dialog');
      expect(modal).toHaveClass('max-w-md');
    });
  });

  describe('Footer', () => {
    it('should render footer when provided', () => {
      render(
        <Modal isOpen={true} onClose={() => {}} footer={<button>Submit</button>}>
          Content
        </Modal>
      );

      const footerButton = screen.getByRole('button', { name: /Submit/i });
      expect(footerButton).toBeInTheDocument();
    });

    it('should not render footer when not provided', () => {
      render(
        <Modal isOpen={true} onClose={() => {}}>
          Content
        </Modal>
      );

      const footer = screen.queryByTestId('modal-footer');
      expect(footer).not.toBeInTheDocument();
    });
  });

  describe('Animation and Styling', () => {
    it('should have backdrop with blur effect', () => {
      render(
        <Modal isOpen={true} onClose={() => {}}>
          Content
        </Modal>
      );

      const backdrop = screen.getByRole('dialog').previousElementSibling;
      expect(backdrop).toHaveClass('backdrop-blur-sm');
    });

    it('should have rounded corners', () => {
      render(
        <Modal isOpen={true} onClose={() => {}}>
          Content
        </Modal>
      );

      const modal = screen.getByRole('dialog');
      expect(modal).toHaveClass('rounded-xl');
    });

    it('should have shadow', () => {
      render(
        <Modal isOpen={true} onClose={() => {}}>
          Content
        </Modal>
      );

      const modal = screen.getByRole('dialog');
      expect(modal).toHaveClass('shadow-xl');
    });
  });

  describe('Accessibility', () => {
    it('should have dialog role', () => {
      render(
        <Modal isOpen={true} onClose={() => {}}>
          Content
        </Modal>
      );

      const modal = screen.getByRole('dialog');
      expect(modal).toBeInTheDocument();
    });

    it('should have aria-modal attribute', () => {
      render(
        <Modal isOpen={true} onClose={() => {}}>
          Content
        </Modal>
      );

      const modal = screen.getByRole('dialog');
      expect(modal).toHaveAttribute('aria-modal', 'true');
    });

    it('should have aria-labelledby when title is provided', () => {
      render(
        <Modal isOpen={true} onClose={() => {}} title="Test Title">
          Content
        </Modal>
      );

      const modal = screen.getByRole('dialog');
      expect(modal).toHaveAttribute('aria-labelledby', 'modal-title');
    });

    it('should not move focus when opened', () => {
      render(
        <Modal isOpen={true} onClose={() => {}}>
          Content
        </Modal>
      );

      const modal = screen.getByRole('dialog');
      expect(modal).toBeInTheDocument();
      expect(document.activeElement).toBe(document.body);
    });
  });

  describe('Body Overflow', () => {
    beforeEach(() => {
      document.body.style.overflow = '';
    });

    afterEach(() => {
      document.body.style.overflow = '';
    });

    it('should hide body overflow when modal is open', () => {
      render(
        <Modal isOpen={true} onClose={() => {}}>
          Content
        </Modal>
      );

      expect(document.body.style.overflow).toBe('hidden');
    });

    it('should restore body overflow when modal is closed', () => {
      const { rerender } = render(
        <Modal isOpen={true} onClose={() => {}}>
          Content
        </Modal>
      );

      expect(document.body.style.overflow).toBe('hidden');

      rerender(
        <Modal isOpen={false} onClose={() => {}}>
          Content
        </Modal>
      );

      expect(document.body.style.overflow).toBe('unset');
    });
  });

  describe('Edge Cases', () => {
    it('should render with empty children', () => {
      render(
        <Modal isOpen={true} onClose={() => {}}>
          {null}
        </Modal>
      );

      const modal = screen.getByRole('dialog');
      expect(modal).toBeInTheDocument();
    });

    it('should render with null children', () => {
      render(
        <Modal isOpen={true} onClose={() => {}}>
          {null}
        </Modal>
      );

      const modal = screen.getByRole('dialog');
      expect(modal).toBeInTheDocument();
    });

    it('should handle rapid open/close', () => {
      const { rerender } = render(
        <Modal isOpen={true} onClose={() => {}}>
          Content
        </Modal>
      );

      expect(screen.getByRole('dialog')).toBeInTheDocument();

      rerender(
        <Modal isOpen={false} onClose={() => {}}>
          Content
        </Modal>
      );

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

      rerender(
        <Modal isOpen={true} onClose={() => {}}>
          Content
        </Modal>
      );

      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
  });
});
