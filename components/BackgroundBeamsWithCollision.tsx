"use client";

import React, { useRef } from "react";
import { cn } from "@/lib/utils";

export const BackgroundBeamsWithCollision = ({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const parentRef = useRef<HTMLDivElement>(null);

  const beams = [
    { initialX: 10, translateX: 10, duration: 7, repeatDelay: 3, delay: 2 },
    { initialX: 600, translateX: 600, duration: 3, repeatDelay: 3, delay: 4 },
    {
      initialX: 100,
      translateX: 100,
      duration: 7,
      repeatDelay: 7,
      className: "h-6",
    },
    { initialX: 400, translateX: 400, duration: 5, repeatDelay: 14, delay: 4 },
    {
      initialX: 800,
      translateX: 800,
      duration: 11,
      repeatDelay: 2,
      className: "h-20",
    },
    {
      initialX: 1000,
      translateX: 1000,
      duration: 4,
      repeatDelay: 2,
      className: "h-12",
    },
    {
      initialX: 1200,
      translateX: 1200,
      duration: 6,
      repeatDelay: 4,
      delay: 2,
      className: "h-6",
    },
  ];

  return (
    <div
      ref={parentRef}
      className={cn(
        "fixed inset-0 w-full h-auto min-h-screen pointer-events-none", // Stretches infinitely
        "bg-gradient-to-b from-white to-neutral-100 dark:from-neutral-950 dark:to-neutral-800",
        className
      )}
    >
      {beams.map((beam, index) => (
        <CollisionMechanism
          key={beam.initialX + "beam-idx"}
          index={index}
          beamOptions={beam}
          containerRef={containerRef}
          parentRef={parentRef}
        />
      ))}
      {children}
    </div>
  );
};

const CollisionMechanism = React.forwardRef<
  HTMLDivElement,
  {
    containerRef: React.RefObject<HTMLDivElement>;
    parentRef: React.RefObject<HTMLDivElement>;
    index: number;
    beamOptions?: {
      initialX?: number;
      translateX?: number;
      initialY?: number;
      translateY?: number;
      rotate?: number;
      className?: string;
      duration?: number;
      delay?: number;
      repeatDelay?: number;
    };
  }
>(({ beamOptions = {}, index }, ref) => {
  const initialY = beamOptions.initialY || "-200px";
  const translateY = beamOptions.translateY || "1800px";
  const initialX =
    typeof beamOptions.initialX === "number"
      ? `${beamOptions.initialX}px`
      : beamOptions.initialX || "0px";
  const translateX =
    typeof beamOptions.translateX === "number"
      ? `${beamOptions.translateX}px`
      : beamOptions.translateX || "0px";

  return (
    <div
      ref={ref}
      style={
        {
          "--beam-initial-x": initialX,
          "--beam-initial-y": initialY,
          "--beam-translate-x": translateX,
          "--beam-translate-y": translateY,
          "--beam-rotate": `${beamOptions.rotate || 0}deg`,
          animationName: "beam-fall",
          animationDuration: `${beamOptions.duration || 8}s`,
          animationDelay: `${beamOptions.delay || 0}s`,
          animationTimingFunction: "linear",
          animationIterationCount: "infinite",
          animationFillMode: "both",
        } as React.CSSProperties
      }
      className={cn(
        "absolute left-0 top-20 m-auto h-14 w-px rounded-full bg-gradient-to-t from-indigo-500 via-purple-500 to-transparent",
        beamOptions.className
      )}
    />
  );
});

CollisionMechanism.displayName = "CollisionMechanism";
