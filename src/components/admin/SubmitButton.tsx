"use client";

type Props = {
  children: React.ReactNode;
  className?: string;
  confirmMessage?: string;
  name?: string;
  value?: string;
};

export default function SubmitButton({ children, className, confirmMessage, name, value }: Props) {
  return (
    <button
      type="submit"
      className={className}
      name={name}
      value={value}
      onClick={(event) => {
        if (confirmMessage && !window.confirm(confirmMessage)) {
          event.preventDefault();
        }
      }}
    >
      {children}
    </button>
  );
}
