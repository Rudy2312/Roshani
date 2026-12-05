"use client";

import React, { useLayoutEffect, useRef, useState } from "react";
import "./RubberSegment.css";

export interface RubberSegmentItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: number;
  sectionTitle?: string;
}

interface RubberSegmentProps {
  items: Array<string | RubberSegmentItem>;
  activeIndex?: number;
  defaultValue?: string;
  onChange?: (value: string, index: number) => void;
  vertical?: boolean;
  collapsed?: boolean;
  frame?: boolean;
  size?: "sm" | "md" | "lg";
  trackColor?: string;
  thumbColor?: string;
  textColor?: string;
  activeTextColor?: string;
  radius?: number;
  inset?: number;
  stretch?: number;
  squash?: number;
  speed?: number;
  glide?: number;
  className?: string;
}

export default function RubberSegment({
  items,
  activeIndex,
  defaultValue,
  onChange,
  vertical = false,
  collapsed = false,
  frame = false,
  size = "md",
  trackColor = "transparent",
  thumbColor = "#C96B50",
  textColor = "#C9C4BA",
  activeTextColor = "#FFFFFF",
  radius = 999,
  inset = 0,
  stretch = 12,
  squash = 8,
  speed = 560,
  glide = 0.72,
  className = "",
}: RubberSegmentProps) {
  const [uncontrolledIndex, setUncontrolledIndex] = useState(() =>
    Math.max(
      0,
      items.findIndex((item) =>
        (typeof item === "string" ? item : item.label) === defaultValue
      )
    )
  );
  const current = activeIndex ?? uncontrolledIndex;
  const stageRef = useRef<HTMLDivElement | null>(null);
  const thumbRef = useRef<HTMLSpanElement | null>(null);
  const animationRef = useRef<Animation | null>(null);
  const hasPositionedRef = useRef(false);

  const positionThumb = (animate: boolean) => {
    const stage = stageRef.current;
    const thumb = thumbRef.current;
    if (!stage || !thumb) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const activeItem = stage.querySelector<HTMLElement>(
      '.rubber-segment__button[aria-current="page"]'
    );
    if (!activeItem) return;

    const stageRect = stage.getBoundingClientRect();
    const targetRect = activeItem.getBoundingClientRect();
    if (!targetRect.width || !targetRect.height) return;

    const target = {
      x: targetRect.left - stageRect.left,
      y: targetRect.top - stageRect.top,
      width: targetRect.width,
      height: targetRect.height,
    };

    if (!hasPositionedRef.current || !animate || reducedMotion) {
      animationRef.current?.cancel();
      Object.assign(thumb.style, {
        width: `${target.width}px`,
        height: `${target.height}px`,
        transform: `translate3d(${target.x}px, ${target.y}px, 0)`,
        opacity: "1",
      });
      hasPositionedRef.current = true;
      return;
    }

    const currentRect = thumb.getBoundingClientRect();
    const start = {
      x: currentRect.left - stageRect.left,
      y: currentRect.top - stageRect.top,
      width: currentRect.width,
      height: currentRect.height,
    };
    if (
      Math.abs(target.x - start.x) < 0.5 &&
      Math.abs(target.y - start.y) < 0.5 &&
      Math.abs(target.width - start.width) < 0.5 &&
      Math.abs(target.height - start.height) < 0.5
    ) {
      return;
    }
    animationRef.current?.cancel();

    const horizontal = !vertical;
    const dx = target.x - start.x;
    const dy = target.y - start.y;
    const overshootX = target.x + dx * (1 - glide) * 0.12;
    const overshootY = target.y + dy * (1 - glide) * 0.12;
    const grow = Math.max(0, stretch) / 100;
    const compress = Math.max(0, squash) / 100;
    const midWidth = horizontal
      ? Math.max(start.width, target.width) * (1 + grow)
      : target.width * (1 - compress);
    const midHeight = horizontal
      ? target.height * (1 - compress)
      : Math.max(start.height, target.height) * (1 + grow);

    Object.assign(thumb.style, {
      opacity: "1",
      width: `${start.width}px`,
      height: `${start.height}px`,
      transform: `translate3d(${start.x}px, ${start.y}px, 0)`,
    });

    animationRef.current = thumb.animate(
      [
        {
          offset: 0,
          width: `${start.width}px`,
          height: `${start.height}px`,
          transform: `translate3d(${start.x}px, ${start.y}px, 0)`,
        },
        {
          offset: 0.68,
          width: `${midWidth}px`,
          height: `${midHeight}px`,
          transform: `translate3d(${overshootX}px, ${overshootY}px, 0)`,
          easing: "cubic-bezier(.22, .82, .25, 1)",
        },
        {
          offset: 0.86,
          width: `${target.width}px`,
          height: `${target.height}px`,
          transform: `translate3d(${target.x}px, ${target.y}px, 0)`,
          easing: "cubic-bezier(.34, 1.2, .64, 1)",
        },
        {
          offset: 1,
          width: `${target.width}px`,
          height: `${target.height}px`,
          transform: `translate3d(${target.x}px, ${target.y}px, 0)`,
        },
      ],
      {
        duration: Math.max(0, speed),
        easing: "cubic-bezier(.22, .8, .24, 1)",
        fill: "forwards",
      }
    );
    animationRef.current.onfinish = () => {
      Object.assign(thumb.style, {
        width: `${target.width}px`,
        height: `${target.height}px`,
        transform: `translate3d(${target.x}px, ${target.y}px, 0)`,
      });
      animationRef.current?.cancel();
      animationRef.current = null;
    };
    hasPositionedRef.current = true;
  };

  useLayoutEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const handleResize = () => positionThumb(false);
    positionThumb(false);
    const observer = new ResizeObserver(() => positionThumb(false));
    observer.observe(stage);
    stage.querySelectorAll("[data-rubber-index]").forEach((item) => {
      observer.observe(item);
    });
    window.addEventListener("resize", handleResize);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", handleResize);
      animationRef.current?.cancel();
      animationRef.current = null;
      hasPositionedRef.current = false;
    };
  }, [items.length, vertical, collapsed, speed, stretch, squash, glide]);

  useLayoutEffect(() => {
    positionThumb(true);
  }, [current]);

  const resolvedIndex =
    items.length === 0 ? -1 : Math.min(Math.max(current, 0), items.length - 1);
  const options = items.map((item, index) =>
    typeof item === "string" ? { id: item, label: item } : item
  );
  const style = {
    "--rs-track": trackColor,
    "--rs-thumb": thumbColor,
    "--rs-text": textColor,
    "--rs-active-text": activeTextColor,
    "--rs-radius": `${radius}px`,
    "--rs-inset": `${inset}px`,
  } as React.CSSProperties;

  return (
    <nav
      className={`rubber-segment rubber-segment--${size}${vertical ? " rubber-segment--vertical" : ""}${collapsed ? " rubber-segment--collapsed" : ""}${frame ? " rubber-segment--framed" : ""} ${className}`.trim()}
      style={style}
      aria-label="Dashboard navigation"
    >
      <div ref={stageRef} className="rubber-segment__stage">
        <span
          ref={thumbRef}
          className="rubber-segment__thumb"
          aria-hidden="true"
        />
        <ul className="rubber-segment__list">
          {options.map((item, index) => {
            const content = (
              <>
                <span className="rubber-segment__main">
                  {item.icon && (
                    <span className="rubber-segment__icon">{item.icon}</span>
                  )}
                  {!collapsed && (
                    <span className="rubber-segment__label">{item.label}</span>
                  )}
                </span>
                {!collapsed && typeof item.badge === "number" && item.badge > 0 && (
                  <span className="rubber-segment__badge">{item.badge}</span>
                )}
              </>
            );
            const sectionClass = item.sectionTitle
              ? "rubber-segment__item rubber-segment__item--section"
              : "rubber-segment__item";

            return (
              <li
                key={item.id || index}
                className={sectionClass}
                data-section={item.sectionTitle}
                data-rubber-index={index}
              >
                <button
                  type="button"
                  className="rubber-segment__button"
                  title={collapsed ? item.label : undefined}
                  aria-current={index === resolvedIndex ? "page" : undefined}
                  onClick={() => {
                    if (index !== resolvedIndex) {
                      if (activeIndex === undefined) setUncontrolledIndex(index);
                      onChange?.(item.label, index);
                    }
                  }}
                >
                  {content}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
