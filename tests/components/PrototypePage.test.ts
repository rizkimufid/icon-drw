// @vitest-environment jsdom
import { render, screen } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import PrototypePage from '../../src/routes/prototype/+page.svelte';

describe('prototype page', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
      },
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('shows a non-blocking alert when Canvas 2D is unavailable while keeping text search', () => {
    render(PrototypePage);

    expect(screen.getByRole('main').id).toBe('main-content');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toContain('Sketch an icon');
    expect(screen.getByRole('alert').textContent).toContain('Canvas 2D could not be initialized');
    expect(screen.getByLabelText('Search icons')).toBeTruthy();
  });

  it('renders drawing canvas, brush slider, undo/clear controls, and search input when Canvas 2D is available', () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      setTransform: vi.fn(),
      clearRect: vi.fn(),
      scale: vi.fn(),
      beginPath: vi.fn(),
      arc: vi.fn(),
      fill: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
    } as unknown as CanvasRenderingContext2D);

    const { container } = render(PrototypePage);

    expect(screen.getByLabelText('Search icons')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Undo' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Clear' })).toBeTruthy();
    expect(screen.getByLabelText(/Brush size: 3 px/)).toBeTruthy();
    expect(container.querySelector('canvas')).toBeTruthy();
  });
});
