import React from 'react';

interface RupiahInputProps {
  value: number;
  onChange: (value: number) => void;
  className?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
}

/**
 * Formatted Rupiah numeric input displaying Indonesian thousand-separator dots (e.g. 14.500).
 */
export const RupiahInput: React.FC<RupiahInputProps> = ({
  value,
  onChange,
  className = '',
  placeholder = '0',
  required = false,
  disabled = false,
}) => {
  const formatted = value ? Number(value).toLocaleString('id-ID') : '';

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '');
    onChange(digits ? Number(digits) : 0);
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      required={required}
      disabled={disabled}
      value={formatted}
      onChange={handleChange}
      placeholder={placeholder}
      className={className}
    />
  );
};
