import { forwardRef, type ReactNode, type MouseEventHandler } from 'react';
import { Tooltip } from '../../Enhancers/Tooltip/Tooltip';
import './Button.css';

export type ButtonVariant = 'primary' | 'secondary' | 'static' | 'negative';
export type ButtonFillStyle = 'filled' | 'hollow' | 'ghost';
export type ButtonSize = 'xsmall' | 'small' | 'medium' | 'large';

export interface ButtonProps {
  variant?: ButtonVariant;
  fillStyle?: ButtonFillStyle;
  size?: ButtonSize;
  label?: string;
  showLabel?: boolean;
  icon?: ReactNode;
  iconPosition?: 'start' | 'end';
  disabled?: boolean;
  onClick?: MouseEventHandler<HTMLButtonElement>;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  'aria-label'?: string;
  /**
   * Show the automatic tooltip on icon-only buttons.
   * The tooltip uses `label` as its content. Has no effect when `showLabel` is true.
   * @default true
   */
  showTooltip?: boolean;
  /** @deprecated Use `showTooltip={false}`. */
  disableTooltip?: boolean;
  /**
   * Hold the icon-only tooltip open, for example to confirm an action: set `label` to
   * "Copied" and `tooltipOpen` to true for a moment. See Tooltip's `open`.
   */
  tooltipOpen?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    fillStyle = 'filled',
    size = 'small',
    label,
    showLabel = true,
    icon,
    iconPosition = 'start',
    disabled = false,
    onClick,
    className,
    type = 'button',
    'aria-label': ariaLabel,
    showTooltip,
    disableTooltip,
    tooltipOpen,
  }: ButtonProps,
  ref,
) {
  const tooltipEnabled = showTooltip ?? !disableTooltip;
  const hasIcon = Boolean(icon);
  const hasLabel = showLabel && Boolean(label);
  const iconOnly = hasIcon && !hasLabel;

  const sizeTypographyClass: Record<ButtonSize, string> = {
    xsmall: 'sds-text--interactive-small',
    small: 'sds-text--interactive-medium',
    medium: 'sds-text--interactive-medium',
    large: 'sds-text--interactive-large',
  };

  const classes = [
    'sds-button',
    `sds-button--${size}`,
    `sds-button--${variant}-${fillStyle}`,
    sizeTypographyClass[size],
    iconOnly && 'sds-button--icon-only',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const btn = (
    <button
      ref={ref}
      type={type}
      className={classes}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel ?? (iconOnly ? label : undefined)}
      aria-disabled={disabled || undefined}
    >
      {hasIcon && iconPosition !== 'end' && (
        <span className="sds-button__icon" aria-hidden="true">
          {icon}
        </span>
      )}
      {hasLabel && <span className="sds-button__label">{label}</span>}
      {hasIcon && iconPosition === 'end' && (
        <span className="sds-button__icon" aria-hidden="true">
          {icon}
        </span>
      )}
    </button>
  );

  if (iconOnly && label && tooltipEnabled) {
    return (
      <Tooltip content={label} disabled={disabled} open={tooltipOpen}>
        {btn}
      </Tooltip>
    );
  }

  return btn;
});
