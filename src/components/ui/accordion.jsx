"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const AccordionContext = React.createContext({
  type: "single",
  value: null,
  onValueChange: () => {},
});

const Accordion = ({
  type = "single",
  value,
  onValueChange,
  className,
  children,
  ...props
}) => {
  const [internalValue, setInternalValue] = React.useState(
    value !== undefined ? value : type === "single" ? null : []
  );
  const controlled = value !== undefined;
  const currentValue = controlled ? value : internalValue;

  const handleValueChange = (newValue) => {
    if (!controlled) {
      if (type === "single") {
        setInternalValue(currentValue === newValue ? null : newValue);
      } else {
        const prevArray = Array.isArray(currentValue) ? currentValue : [];
        setInternalValue(
          prevArray.includes(newValue)
            ? prevArray.filter((v) => v !== newValue)
            : [...prevArray, newValue]
        );
      }
    }
    if (type === "single") {
      onValueChange?.(currentValue === newValue ? null : newValue);
    } else {
      const prevArray = Array.isArray(currentValue) ? currentValue : [];
      const newArray = prevArray.includes(newValue)
        ? prevArray.filter((v) => v !== newValue)
        : [...prevArray, newValue];
      onValueChange?.(newArray);
    }
  };

  return (
    <AccordionContext.Provider
      value={{ type, value: currentValue, onValueChange: handleValueChange }}
    >
      <div className={cn("w-full", className)} {...props}>
        {children}
      </div>
    </AccordionContext.Provider>
  );
};

const AccordionItem = React.forwardRef(
  ({ className, value, children, ...props }, ref) => {
    const context = React.useContext(AccordionContext);
    const isOpen =
      context.type === "single"
        ? context.value === value
        : Array.isArray(context.value) && context.value.includes(value);

    return (
      <div
        ref={ref}
        className={cn("border-b", className)}
        data-state={isOpen ? "open" : "closed"}
        {...props}
      >
        {React.Children.map(children, (child) => {
          if (React.isValidElement(child)) {
            return React.cloneElement(child, { itemValue: value, isOpen });
          }
          return child;
        })}
      </div>
    );
  }
);
AccordionItem.displayName = "AccordionItem";

const AccordionTrigger = React.forwardRef(
  ({ className, children, itemValue, isOpen, ...props }, ref) => {
    const context = React.useContext(AccordionContext);

    return (
      <button
        ref={ref}
        type="button"
        className={cn(
          "flex w-full flex-1 items-center justify-between py-4 font-medium transition-all hover:underline",
          className
        )}
        onClick={() => context.onValueChange(itemValue)}
        aria-expanded={isOpen}
        {...props}
      >
        {children}
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 transition-transform duration-200",
            isOpen && "rotate-180"
          )}
        />
      </button>
    );
  }
);
AccordionTrigger.displayName = "AccordionTrigger";

const AccordionContent = React.forwardRef(
  ({ className, children, isOpen, itemValue, ...props }, ref) => {
    // Destructure internal props to prevent them from reaching the DOM
    return (
      <div
        ref={ref}
        className={cn(
          "overflow-hidden text-sm transition-all",
          isOpen ? "max-h-[1000px] opacity-100" : "max-h-0 opacity-0"
        )}
        {...props}
      >
        <div className={cn("pb-4 pt-0", className)}>{children}</div>
      </div>
    );
  }
);
AccordionContent.displayName = "AccordionContent";

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
