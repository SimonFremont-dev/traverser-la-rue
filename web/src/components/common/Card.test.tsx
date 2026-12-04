/**
 * Card Component Tests
 * Test the reusable Card component
 */

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Card, CardHeader, CardBody, CardFooter } from './Card';

describe('Card Component', () => {
  describe('Basic Card', () => {
    it('should render with children', () => {
      render(<Card>Card content</Card>);
      
      const card = screen.getByText('Card content');
      expect(card).toBeInTheDocument();
    });

    it('should render with default variant', () => {
      render(<Card>Content</Card>);
      
      const card = screen.getByText('Content').parentElement;
      expect(card).toHaveClass('bg-white');
      expect(card).toHaveClass('shadow-card');
    });

    it('should have rounded corners', () => {
      render(<Card>Content</Card>);
      
      const card = screen.getByText('Content').parentElement;
      expect(card).toHaveClass('rounded-xl');
    });

    it('should accept custom className', () => {
      render(<Card className="custom-class">Content</Card>);
      
      const card = screen.getByText('Content').parentElement;
      expect(card).toHaveClass('custom-class');
    });

    it('should accept data-testid', () => {
      render(<Card data-testid="test-card">Content</Card>);
      
      const card = screen.getByTestId('test-card');
      expect(card).toBeInTheDocument();
    });
  });

  describe('Variants', () => {
    it('should render with default variant', () => {
      render(<Card variant="default">Content</Card>);
      
      const card = screen.getByText('Content').parentElement;
      expect(card).toHaveClass('bg-white');
      expect(card).toHaveClass('shadow-card');
    });

    it('should render with bordered variant', () => {
      render(<Card variant="bordered">Content</Card>);
      
      const card = screen.getByText('Content').parentElement;
      expect(card).toHaveClass('border');
      expect(card).toHaveClass('border-slate-200');
    });

    it('should render with elevated variant', () => {
      render(<Card variant="elevated">Content</Card>);
      
      const card = screen.getByText('Content').parentElement;
      expect(card).toHaveClass('shadow-lg');
    });

    it('should default to default variant', () => {
      render(<Card>Content</Card>);
      
      const card = screen.getByText('Content').parentElement;
      expect(card).toHaveClass('shadow-card');
    });
  });

  describe('Padding', () => {
    it('should render with no padding', () => {
      render(<Card padding="none">Content</Card>);
      
      const card = screen.getByText('Content').parentElement;
      expect(card).not.toHaveClass('p-4', 'p-6', 'p-8');
    });

    it('should render with sm padding', () => {
      render(<Card padding="sm">Content</Card>);
      
      const card = screen.getByText('Content').parentElement;
      expect(card).toHaveClass('p-4');
    });

    it('should render with md padding', () => {
      render(<Card padding="md">Content</Card>);
      
      const card = screen.getByText('Content').parentElement;
      expect(card).toHaveClass('p-6');
    });

    it('should render with lg padding', () => {
      render(<Card padding="lg">Content</Card>);
      
      const card = screen.getByText('Content').parentElement;
      expect(card).toHaveClass('p-8');
    });

    it('should default to md padding', () => {
      render(<Card>Content</Card>);
      
      const card = screen.getByText('Content').parentElement;
      expect(card).toHaveClass('p-6');
    });
  });

  describe('Card Header', () => {
    it('should render header with children', () => {
      render(
        <Card>
          <CardHeader>Header text</CardHeader>
        </Card>
      );

      const header = screen.getByText('Header text');
      expect(header).toBeInTheDocument();
    });

    it('should have header styling', () => {
      render(
        <Card>
          <CardHeader>Header</CardHeader>
        </Card>
      );

      const header = screen.getByText('Header');
      expect(header).toHaveClass('text-lg');
      expect(header).toHaveClass('font-semibold');
      expect(header).toHaveClass('text-slate-900');
      expect(header).toHaveClass('mb-4');
    });

    it('should accept custom className', () => {
      render(
        <Card>
          <CardHeader className="custom-header">Header</CardHeader>
        </Card>
      );

      const header = screen.getByText('Header');
      expect(header).toHaveClass('custom-header');
    });

    it('should accept data-testid', () => {
      render(
        <Card>
          <CardHeader data-testid="card-header">Header</CardHeader>
        </Card>
      );

      const header = screen.getByTestId('card-header');
      expect(header).toBeInTheDocument();
    });
  });

  describe('Card Body', () => {
    it('should render body with children', () => {
      render(
        <Card>
          <CardBody>Body text</CardBody>
        </Card>
      );

      const body = screen.getByText('Body text');
      expect(body).toBeInTheDocument();
    });

    it('should accept custom className', () => {
      render(
        <Card>
          <CardBody className="custom-body">Body</CardBody>
        </Card>
      );

      const body = screen.getByText('Body');
      expect(body).toHaveClass('custom-body');
    });

    it('should accept data-testid', () => {
      render(
        <Card>
          <CardBody data-testid="card-body">Body</CardBody>
        </Card>
      );

      const body = screen.getByTestId('card-body');
      expect(body).toBeInTheDocument();
    });
  });

  describe('Card Footer', () => {
    it('should render footer with children', () => {
      render(
        <Card>
          <CardFooter>Footer text</CardFooter>
        </Card>
      );

      const footer = screen.getByText('Footer text');
      expect(footer).toBeInTheDocument();
    });

    it('should accept custom className', () => {
      render(
        <Card>
          <CardFooter className="custom-footer">Footer</CardFooter>
        </Card>
      );

      const footer = screen.getByText('Footer');
      expect(footer).toHaveClass('custom-footer');
    });

    it('should accept data-testid', () => {
      render(
        <Card>
          <CardFooter data-testid="card-footer">Footer</CardFooter>
        </Card>
      );

      const footer = screen.getByTestId('card-footer');
      expect(footer).toBeInTheDocument();
    });
  });

  describe('Complete Card Structure', () => {
    it('should render complete card with header, body, and footer', () => {
      render(
        <Card>
          <CardHeader>Title</CardHeader>
          <CardBody>Content</CardBody>
          <CardFooter>Footer</CardFooter>
        </Card>
      );

      const header = screen.getByText('Title');
      const body = screen.getByText('Content');
      const footer = screen.getByText('Footer');

      expect(header).toBeInTheDocument();
      expect(body).toBeInTheDocument();
      expect(footer).toBeInTheDocument();
    });

    it('should render card with only header and body', () => {
      render(
        <Card>
          <CardHeader>Title</CardHeader>
          <CardBody>Content</CardBody>
        </Card>
      );

      const header = screen.getByText('Title');
      const body = screen.getByText('Content');
      const footer = screen.queryByText(/Footer/i);

      expect(header).toBeInTheDocument();
      expect(body).toBeInTheDocument();
      expect(footer).not.toBeInTheDocument();
    });

    it('should render card with only body', () => {
      render(
        <Card>
          <CardBody>Content</CardBody>
        </Card>
      );

      const body = screen.getByText('Content');
      const header = screen.queryByText(/Header/i);
      const footer = screen.queryByText(/Footer/i);

      expect(body).toBeInTheDocument();
      expect(header).not.toBeInTheDocument();
      expect(footer).not.toBeInTheDocument();
    });
  });

  describe('Styling Combinations', () => {
    it('should combine variant and padding classes', () => {
      render(
        <Card variant="bordered" padding="lg">
          Content
        </Card>
      );

      const card = screen.getByText('Content').parentElement;
      expect(card).toHaveClass('border');
      expect(card).toHaveClass('border-slate-200');
      expect(card).toHaveClass('p-8');
    });

    it('should combine all props correctly', () => {
      render(
        <Card 
          variant="elevated" 
          padding="sm" 
          className="extra-class" 
          data-testid="custom-card"
        >
          Content
        </Card>
      );

      const card = screen.getByTestId('custom-card');
      expect(card).toHaveClass('shadow-lg');
      expect(card).toHaveClass('p-4');
      expect(card).toHaveClass('extra-class');
    });
  });

  describe('Edge Cases', () => {
    it('should render with empty children', () => {
      render(<Card />);
      
      const card = screen.getByRole('generic');
      expect(card).toBeInTheDocument();
    });

    it('should render with null children', () => {
      render(<Card>{null}</Card>);
      
      const card = screen.getByRole('generic');
      expect(card).toBeInTheDocument();
    });

    it('should render with undefined children', () => {
      render(<Card>{undefined}</Card>);
      
      const card = screen.getByRole('generic');
      expect(card).toBeInTheDocument();
    });

    it('should render with multiple children', () => {
      render(
        <Card>
          <p>Paragraph 1</p>
          <p>Paragraph 2</p>
          <p>Paragraph 3</p>
        </Card>
      );

      const p1 = screen.getByText('Paragraph 1');
      const p2 = screen.getByText('Paragraph 2');
      const p3 = screen.getByText('Paragraph 3');

      expect(p1).toBeInTheDocument();
      expect(p2).toBeInTheDocument();
      expect(p3).toBeInTheDocument();
    });
  });

  describe('Semantic HTML', () => {
    it('should render as div by default', () => {
      render(<Card>Content</Card>);
      
      const card = screen.getByText('Content').parentElement;
      expect(card?.tagName.toLowerCase()).toBe('div');
    });

    it('should allow custom div attributes', () => {
      render(<Card id="custom-id" role="region" aria-label="Custom card">Content</Card>);
      
      const card = screen.getByLabelText('Custom card');
      expect(card).toHaveAttribute('id', 'custom-id');
      expect(card).toHaveAttribute('role', 'region');
    });
  });
});
