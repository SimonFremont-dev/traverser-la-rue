/**
 * Input Component Tests
 * Test the reusable Input component
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Input } from './Input';

describe('Input Component', () => {
  describe('Basic Rendering', () => {
    it('should render with default props', () => {
      render(<Input />);
      
      const input = screen.getByRole('textbox');
      expect(input).toBeInTheDocument();
    });

    it('should render with label', () => {
      render(<Input label="Username" />);
      
      const label = screen.getByLabelText('Username');
      expect(label).toBeInTheDocument();
    });

    it('should render with placeholder', () => {
      render(<Input placeholder="Enter text" />);
      
      const input = screen.getByPlaceholderText('Enter text');
      expect(input).toBeInTheDocument();
    });

    it('should render with type', () => {
      render(<Input type="email" />);
      
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('type', 'email');
    });
  });

  describe('Input Types', () => {
    const types = ['text', 'email', 'password', 'number', 'tel', 'url', 'search'] as const;

    types.forEach((type) => {
      it(`should render with type ${type}`, () => {
        render(<Input type={type} />);
        
        const input = screen.getByRole('textbox');
        expect(input).toHaveAttribute('type', type);
      });
    });

    it('should default to text type', () => {
      render(<Input />);
      
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('type', 'text');
    });
  });

  describe('Label', () => {
    it('should render label with for attribute matching input id', () => {
      render(<Input label="Email" id="email-input" />);
      
      const input = screen.getByLabelText('Email');
      expect(input).toBeInTheDocument();
      expect(input).toHaveAttribute('id', 'email-input');
    });

    it('should generate unique id when none provided', () => {
      render(<Input label="Test Input" />);
      
      const input = screen.getByLabelText('Test Input');
      expect(input).toHaveAttribute('id');
    });

    it('should associate label with input', () => {
      render(<Input label="Name" />);
      
      const label = screen.getByLabelText('Name');
      const input = screen.getByRole('textbox');
      
      expect(label).toHaveAttribute('for', input.id);
    });
  });

  describe('Error State', () => {
    it('should render error message', () => {
      render(<Input error="Invalid input" />);
      
      const error = screen.getByText('Invalid input');
      expect(error).toBeInTheDocument();
    });

    it('should not render error when none provided', () => {
      render(<Input />);
      
      const error = screen.queryByRole('alert');
      expect(error).not.toBeInTheDocument();
    });

    it('should apply error styling to input', () => {
      render(<Input error="Error" />);
      
      const input = screen.getByRole('textbox');
      expect(input).toHaveClass('border-danger-500');
    });

    it('should apply error styling to label', () => {
      render(<Input label="Email" error="Invalid" />);
      
      const label = screen.getByLabelText('Email');
      expect(label).toHaveClass('text-danger-600');
    });
  });

  describe('Hint', () => {
    it('should render hint text', () => {
      render(<Input hint="Enter at least 8 characters" />);
      
      const hint = screen.getByText('Enter at least 8 characters');
      expect(hint).toBeInTheDocument();
    });

    it('should not render hint when none provided', () => {
      render(<Input />);
      
      const hint = screen.queryByText(/Enter at least/i);
      expect(hint).not.toBeInTheDocument();
    });
  });

  describe('Icons', () => {
    it('should render left icon', () => {
      render(
        <Input leftIcon={<span data-testid="left-icon">🔍</span>} />
      );

      const icon = screen.getByTestId('left-icon');
      expect(icon).toBeInTheDocument();
    });

    it('should render right icon', () => {
      render(
        <Input rightIcon={<span data-testid="right-icon">✓</span>} />
      );

      const icon = screen.getByTestId('right-icon');
      expect(icon).toBeInTheDocument();
    });

    it('should render both icons', () => {
      render(
        <Input 
          leftIcon={<span data-testid="left-icon">🔍</span>}
          rightIcon={<span data-testid="right-icon">✓</span>}
        />
      );

      const leftIcon = screen.getByTestId('left-icon');
      const rightIcon = screen.getByTestId('right-icon');
      
      expect(leftIcon).toBeInTheDocument();
      expect(rightIcon).toBeInTheDocument();
    });
  });

  describe('Full Width', () => {
    it('should have full width by default', () => {
      render(<Input />);
      
      const input = screen.getByRole('textbox');
      expect(input).toHaveClass('w-full');
    });

    it('should not have full width when false', () => {
      render(<Input fullWidth={false} />);
      
      const input = screen.getByRole('textbox');
      expect(input).not.toHaveClass('w-full');
    });
  });

  describe('Value and onChange', () => {
    it('should render with value', () => {
      render(<Input value="Test value" />);
      
      const input = screen.getByRole('textbox');
      expect(input).toHaveValue('Test value');
    });

    it('should call onChange when input changes', async () => {
      const handleChange = vi.fn();
      render(<Input onChange={handleChange} />);
      
      const input = screen.getByRole('textbox');
      await fireEvent.change(input, { target: { value: 'New value' } });
      
      expect(handleChange).toHaveBeenCalledTimes(1);
    });

    it('should update value when changed', async () => {
      const handleChange = vi.fn();
      render(<Input onChange={handleChange} />);
      
      const input = screen.getByRole('textbox');
      await fireEvent.change(input, { target: { value: 'Updated' } });
      
      expect(input).toHaveValue('Updated');
    });
  });

  describe('Disabled State', () => {
    it('should be disabled when disabled prop is true', () => {
      render(<Input disabled={true} />);
      
      const input = screen.getByRole('textbox');
      expect(input).toBeDisabled();
    });

    it('should not be disabled by default', () => {
      render(<Input />);
      
      const input = screen.getByRole('textbox');
      expect(input).not.toBeDisabled();
    });

    it('should have disabled styling', () => {
      render(<Input disabled={true} />);
      
      const input = screen.getByRole('textbox');
      expect(input).toHaveClass('cursor-not-allowed');
    });
  });

  describe('Focus State', () => {
    it('should apply focus styling when focused', async () => {
      render(<Input />);
      
      const input = screen.getByRole('textbox');
      await fireEvent.focus(input);
      
      // Check for focus ring or border change
      expect(input).toHaveClass('ring-2');
      expect(input).toHaveClass('border-primary-500');
    });

    it('should remove focus styling when blurred', async () => {
      render(<Input />);
      
      const input = screen.getByRole('textbox');
      await fireEvent.focus(input);
      await fireEvent.blur(input);
      
      // Focus ring should be removed
      expect(input).not.toHaveClass('ring-2');
    });
  });

  describe('Required Field', () => {
    it('should accept required prop', () => {
      render(<Input required={true} label="Required Field" />);
      
      const input = screen.getByRole('textbox');
      expect(input).toBeRequired();
    });

    it('should not be required by default', () => {
      render(<Input label="Optional Field" />);
      
      const input = screen.getByRole('textbox');
      expect(input).not.toBeRequired();
    });
  });

  describe('Custom ClassName', () => {
    it('should accept and apply custom className', () => {
      render(<Input className="custom-input" />);
      
      const input = screen.getByRole('textbox');
      expect(input).toHaveClass('custom-input');
    });
  });

  describe('Data Attributes', () => {
    it('should accept data-testid', () => {
      render(<Input data-testid="test-input" />);
      
      const input = screen.getByTestId('test-input');
      expect(input).toBeInTheDocument();
    });

    it('should accept data attributes', () => {
      render(<Input data-custom="value" />);
      
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('data-custom', 'value');
    });
  });

  describe('Name Attribute', () => {
    it('should accept name attribute', () => {
      render(<Input name="username" />);
      
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('name', 'username');
    });
  });

  describe('Max Length', () => {
    it('should accept maxLength attribute', () => {
      render(<Input maxLength={10} />);
      
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('maxlength', '10');
    });
  });

  describe('Accessibility', () => {
    it('should have textbox role', () => {
      render(<Input />);
      
      const input = screen.getByRole('textbox');
      expect(input).toBeInTheDocument();
    });

    it('should accept aria-label', () => {
      render(<Input aria-label="Search field" />);
      
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('aria-label', 'Search field');
    });

    it('should accept aria-describedby', () => {
      render(<Input aria-describedby="description" />);
      
      const input = screen.getByRole('textbox');
      expect(input).toHaveAttribute('aria-describedby', 'description');
    });
  });

  describe('Edge Cases', () => {
    it('should render with empty label', () => {
      render(<Input label="" />);
      
      const input = screen.getByRole('textbox');
      expect(input).toBeInTheDocument();
    });

    it('should render with empty error', () => {
      render(<Input error="" />);
      
      const input = screen.getByRole('textbox');
      expect(input).toBeInTheDocument();
    });

    it('should render with empty hint', () => {
      render(<Input hint="" />);
      
      const input = screen.getByRole('textbox');
      expect(input).toBeInTheDocument();
    });

    it('should render with very long placeholder', () => {
      const longPlaceholder = 'A'.repeat(100);
      render(<Input placeholder={longPlaceholder} />);
      
      const input = screen.getByPlaceholderText(longPlaceholder);
      expect(input).toBeInTheDocument();
    });
  });
});
