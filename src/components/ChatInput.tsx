import React, { useState, useEffect, useRef, useCallback } from 'react';

export default function ChatInput({ value, onChange, onSend, placeholder, style, className, featureMode, isMobile, maxLength = 4000, disabled = false }: any) {
  const [localValue, setLocalValue] = useState(value || '');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setLocalValue(value || '');
  }, [value]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = e.target.value;
    if (maxLength && newValue.length > maxLength) return;
    setLocalValue(newValue);
    if (onChange) onChange(newValue);
  }, [onChange, maxLength]);

  const handleSend = useCallback(() => {
    const trimmed = localValue.trim();
    if (trimmed && !disabled) {
      onSend(trimmed);
      setLocalValue('');
    }
  }, [localValue, onSend, disabled]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }, [handleSend]);

  const charCount = localValue.length;
  const isNearLimit = maxLength && charCount > maxLength * 0.9;

  return (
    <div style={{ position: "relative", display: "flex", width: "100%" }}>
      <input
        ref={inputRef}
        className={className}
        value={localValue}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        aria-label={placeholder || "Chat input"}
        autoComplete="off"
        style={{
          ...style,
          fontSize: isMobile ? 16 : 10,
          width: "100%",
          paddingRight: 40,
          opacity: disabled ? 0.6 : 1,
        }}
      />
      <div style={{
        position: "absolute",
        right: 8,
        top: "50%",
        transform: "translateY(-50%)",
        fontSize: 9,
        color: isNearLimit ? "#f87171" : "#64748b",
        pointerEvents: "none",
        transition: "color 0.2s",
      }}>
        {charCount}
      </div>
    </div>
  );
}
