import { useEffect, useRef } from "react";
import "./DesignerMark.css";

/** Shared signature, including above native story dialogs, without capturing clicks. */
export function DesignerMark() {
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = mark.current;
    if (!node || typeof node.showPopover !== "function") return;
    const bringForward = () => {
      if (!node.isConnected) return;
      try {
        if (node.matches(":popover-open")) node.hidePopover();
        node.showPopover();
      } catch { /* The decorative signature must never interrupt the game. */ }
    };
    const containsDialog = (element: Node) => element instanceof Element && (element.matches("dialog") || Boolean(element.querySelector("dialog")));
    const observer = new MutationObserver(records => {
      if (records.some(record => record.type === "attributes"
        ? record.target instanceof HTMLDialogElement
        : [...record.addedNodes, ...record.removedNodes].some(containsDialog))) bringForward();
    });
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open"] });
    bringForward();
    return () => { observer.disconnect(); if (node.isConnected && node.matches(":popover-open")) node.hidePopover(); };
  }, []);
  return <span ref={mark} popover="manual" className="designer-mark" lang="en">designed by Oct10_lib</span>;
}
