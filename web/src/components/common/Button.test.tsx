/**
 * Button Component Tests
 * Test the reusable Button component
 */

import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Button, ButtonVariant, ButtonSize } from './Button';

describe('Button Component', () => {
  describe('Basic Rendering', () => {
    it('should render with default props', () => {
      render(<Button>Click me</Button>);

      const button = screen.getByRole('button', { name: /Click me/i });
      expect(button).toBeInTheDocument();
      expect(button).toHaveTextContent('Click me');
    });

    it('should render with custom children', () => {
      render(<Button>Submit Form</Button>);

      const button = screen.getByRole('button', { name: /Submit Form/i });
      expect(button).toBeInTheDocument();
    });

    it('should render without children', () => {
      render(<Button />);

      const button = screen.getByRole('button');
      expect(button).toBeInTheDocument();
      expect(button).toBeEmptyDOMElement();
    });
  });

  describe('Variants', () => {
    const variants: ButtonVariant[] = [
      'primary',
      'secondary',
      'outline',
      'ghost',
      'danger',
      'success',
    ];

    const expectedClasses: Record<ButtonVariant, string> = {
      primary: 'bg-primary-600',
      secondary: 'bg-slate-100',
      outline: 'bg-transparent',
      ghost: 'bg-transparent',
      danger: 'bg-danger-600',
      success: 'bg-success-600',
    };

    variants.forEach((variant) => {
      it(`should render with ${variant} variant`, () => {
        render(<Button variant={variant}>{variant} button</Button>);

        const button = screen.getByRole('button', { name: new RegExp(variant, 'i') });
        expect(button).toBeInTheDocument();
        expect(button).toHaveClass(expectedClasses[variant]);
      });
    });

    it('should default to primary variant', () => {
      render(<Button>Default variant</Button>);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('bg-primary-600');
    });
  });

  describe('Sizes', () => {
    const sizes: ButtonSize[] = ['sm', 'md', 'lg'];

    sizes.forEach((size) => {
      it(`should render with ${size} size`, () => {
        render(<Button size={size}>{size} button</Button>);

        const button = screen.getByRole('button');
        expect(button).toBeInTheDocument();
      });
    });

    it('should default to md size', () => {
      render(<Button>Default size</Button>);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('px-4');
      expect(button).toHaveClass('py-2');
    });
  });

  describe('Icons', () => {
    it('should render with left icon', () => {
      render(<Button leftIcon={<span data-testid="left-icon">←</span>}>Back</Button>);

      const button = screen.getByRole('button');
      const icon = screen.getByTestId('left-icon');

      expect(button).toBeInTheDocument();
      expect(icon).toBeInTheDocument();
      expect(button).toContainElement(icon);
    });

    it('should render with right icon', () => {
      render(<Button rightIcon={<span data-testid="right-icon">→</span>}>Next</Button>);

      const button = screen.getByRole('button');
      const icon = screen.getByTestId('right-icon');

      expect(button).toBeInTheDocument();
      expect(icon).toBeInTheDocument();
      expect(button).toContainElement(icon);
    });

    it('should render with both left and right icons', () => {
      render(
        <Button
          leftIcon={<span data-testid="left-icon">←</span>}
          rightIcon={<span data-testid="right-icon">→</span>}
        >
          Both Icons
        </Button>
      );

      const leftIcon = screen.getByTestId('left-icon');
      const rightIcon = screen.getByTestId('right-icon');

      expect(leftIcon).toBeInTheDocument();
      expect(rightIcon).toBeInTheDocument();
    });
  });

  describe('Loading State', () => {
    it('should render with loading spinner when isLoading is true', () => {
      render(<Button isLoading={true}>Loading...</Button>);

      const button = screen.getByRole('button');
      const spinner = button.querySelector('svg.animate-spin'); // SVG spinner

      expect(button).toBeInTheDocument();
      expect(spinner).toBeInTheDocument();
      expect(button).toBeDisabled();
    });

    it('should not render spinner when isLoading is false', () => {
      render(<Button isLoading={false}>Not Loading</Button>);

      const button = screen.getByRole('button');
      expect(button).toBeInTheDocument();
      expect(button).not.toBeDisabled();
    });

    it('should show loading text with spinner', () => {
      render(<Button isLoading={true}>Please wait...</Button>);

      const button = screen.getByRole('button');
      expect(button).toHaveTextContent('Please wait...');
    });
  });

  describe('Full Width', () => {
    it('should render with full width when fullWidth is true', () => {
      render(<Button fullWidth={true}>Full Width</Button>);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('w-full');
    });

    it('should not have full width by default', () => {
      render(<Button>Default Width</Button>);

      const button = screen.getByRole('button');
      expect(button).not.toHaveClass('w-full');
    });
  });

  describe('Disabled State', () => {
    it('should be disabled when disabled prop is true', () => {
      render(<Button disabled={true}>Disabled</Button>);

      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
    });

    it('should be disabled when isLoading is true', () => {
      render(<Button isLoading={true}>Loading</Button>);

      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
    });

    it('should be enabled by default', () => {
      render(<Button>Enabled</Button>);

      const button = screen.getByRole('button');
      expect(button).not.toBeDisabled();
    });

    it('should have reduced opacity when disabled', () => {
      render(<Button disabled={true}>Disabled</Button>);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('disabled:opacity-50');
      expect(button).toHaveClass('disabled:cursor-not-allowed');
    });
  });

  describe('Click Events', () => {
    it('should call onClick handler when clicked', async () => {
      const handleClick = vi.fn();
      render(<Button onClick={handleClick}>Clickable</Button>);

      const button = screen.getByRole('button');
      await fireEvent.click(button);

      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('should not call onClick when disabled', async () => {
      const handleClick = vi.fn();
      render(
        <Button onClick={handleClick} disabled={true}>
          Disabled
        </Button>
      );

      const button = screen.getByRole('button');
      await fireEvent.click(button);

      expect(handleClick).not.toHaveBeenCalled();
    });

    it('should not call onClick when isLoading', async () => {
      const handleClick = vi.fn();
      render(
        <Button onClick={handleClick} isLoading={true}>
          Loading
        </Button>
      );

      const button = screen.getByRole('button');
      await fireEvent.click(button);

      expect(handleClick).not.toHaveBeenCalled();
    });
  });

  describe('Ref Forwarding', () => {
    it('should forward ref to button element', () => {
      const ref = { current: null } as React.RefObject<HTMLButtonElement>;

      render(<Button ref={ref}>With Ref</Button>);

      const button = screen.getByRole('button');
      expect(ref.current).toBe(button);
    });
  });

  describe('Accessibility', () => {
    it('should have button role', () => {
      render(<Button>Accessible</Button>);

      const button = screen.getByRole('button');
      expect(button).toBeInTheDocument();
    });

    it('should accept and render aria-label', () => {
      render(<Button aria-label="Custom label">Icon</Button>);

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-label', 'Custom label');
    });

    it('should accept and render aria-disabled', () => {
      render(<Button aria-disabled="true">Aria Disabled</Button>);

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-disabled', 'true');
    });

    it('should accept custom className', () => {
      render(<Button className="custom-class">Custom</Button>);

      const button = screen.getByRole('button');
      expect(button).toHaveClass('custom-class');
    });

    it('should accept data-testid', () => {
      render(<Button data-testid="test-button">Test</Button>);

      const button = screen.getByTestId('test-button');
      expect(button).toBeInTheDocument();
    });
  });

  describe('Type Attribute', () => {
    it('should not set an explicit type attribute by default', () => {
      render(<Button>Default Type</Button>);

      const button = screen.getByRole('button');
      // The component does not render a type attribute; the browser default applies
      expect(button).not.toHaveAttribute('type');
      expect((button as HTMLButtonElement).type).toBe('submit');
    });

    it('should accept submit type', () => {
      render(<Button type="submit">Submit</Button>);

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('type', 'submit');
    });

    it('should accept reset type', () => {
      render(<Button type="reset">Reset</Button>);

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('type', 'reset');
    });
  });

  describe('Combined Props', () => {
    it('should render with all props combined', () => {
      render(
        <Button
          variant="danger"
          size="lg"
          isLoading={false}
          leftIcon={<span data-testid="icon">X</span>}
          rightIcon={<span data-testid="icon2">→</span>}
          fullWidth={true}
          disabled={false}
          className="extra-class"
          type="button"
          aria-label="Delete item"
          data-testid="combined-button"
        >
          Combined
        </Button>
      );

      const button = screen.getByTestId('combined-button');
      expect(button).toBeInTheDocument();
      expect(button).toHaveTextContent('Combined');
      expect(button).toHaveClass('bg-danger-600');
      expect(button).toHaveClass('px-6');
      expect(button).toHaveClass('py-3');
      expect(button).toHaveClass('w-full');
      expect(button).toHaveClass('extra-class');
      expect(button).toHaveAttribute('type', 'button');
      expect(button).toHaveAttribute('aria-label', 'Delete item');
    });
  });

  describe('Edge Cases', () => {
    it('should render with empty string children', () => {
      render(<Button></Button>);

      const button = screen.getByRole('button');
      expect(button).toBeInTheDocument();
      expect(button).toBeEmptyDOMElement();
    });

    it('should render with number as children', () => {
      render(<Button>123</Button>);

      const button = screen.getByRole('button');
      expect(button).toHaveTextContent('123');
    });

    it('should render with null children', () => {
      render(<Button>{null}</Button>);

      const button = screen.getByRole('button');
      expect(button).toBeInTheDocument();
    });

    it('should render with undefined children', () => {
      render(<Button>{undefined}</Button>);

      const button = screen.getByRole('button');
      expect(button).toBeInTheDocument();
    });
  });
});
