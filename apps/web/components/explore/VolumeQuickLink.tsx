"use client";

import { useState, type ReactNode } from "react";

import type { ContentType } from "@rainbound/db/enums";
import type { ExploreSeriesVolume } from "@rainbound/core/works/server/seriesPage";

import VolumeQuickView from "./VolumeQuickView";

/*
 * Volume da página da série que a pessoa ainda não tem: abre a janela
 * rápida dele (VolumeQuickView), como BookQuickLink abre a de um livro.
 */
export default function VolumeQuickLink({
  volume,
  series,
  myTypeSeries,
  guest,
  className,
  children,
}: {
  volume: ExploreSeriesVolume;
  series: { name: string; type: ContentType };
  myTypeSeries: { id: number; name: string; linked: boolean }[];
  guest: boolean;
  className?: string;
  children: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-haspopup="dialog"
        aria-label={`Abrir ${volume.title}`}
        className={`cursor-pointer text-left ${className ?? ""}`}
      >
        {children}
      </button>

      {isOpen && (
        <VolumeQuickView
          volume={volume}
          series={series}
          myTypeSeries={myTypeSeries}
          guest={guest}
          onClose={() => setIsOpen(false)}
        />
      )}
    </>
  );
}
