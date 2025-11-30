"use client";
import React, { useState } from "react"

export function TestComponent() {
  const [count, setCount] = useState(0)
  const unusedVar = "This should be removed"
  const anotherUnused = 42

  return (
    <div>
      <h1>Count: {count}</h1>
      <button onClick={() => setCount(count + 1)}>Increment</button>
    </div>
  )
}