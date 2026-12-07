"use client";

import React, { useEffect, useRef } from "react";
import * as echarts from "echarts";
import { useAppearance } from "@/lib/appearance";

export interface ChartSeries {
  name: string;
  data: number[];
  colorVar?: string;
}

export function LineChart({
  labels,
  series,
  height = 200,
  yMax,
  unit = ""
}: {
  labels: string[];
  series: ChartSeries[];
  height?: number;
  yMax?: number;
  unit?: string;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const { derived } = useAppearance();

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!chartRef.current) {
      chartRef.current = echarts.init(el);
    }
    const chart = chartRef.current;
    const style = getComputedStyle(document.documentElement);
    const getVar = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;

    const palette = [
      getVar("--chart-1", "#5b8def"),
      getVar("--chart-2", "#e0a458"),
      getVar("--chart-3", "#4fb286"),
      getVar("--chart-4", "#c76f9b"),
      getVar("--chart-5", "#8b7ae0")
    ];
    const muted = getVar("--text-muted", "#707070");
    const hairline = getVar("--hairline-soft", "#e0e0e0");
    const ink = getVar("--ink", "#141414");
    const surface = getVar("--surface-base", "#f3f3f3");

    chart.setOption({
      animationDuration: 220,
      grid: { top: 20, right: 14, bottom: 24, left: 42 },
      tooltip: {
        trigger: "axis",
        backgroundColor: surface,
        borderColor: hairline,
        borderWidth: 1,
        textStyle: { color: ink, fontSize: 12 }
      },
      xAxis: {
        type: "category",
        boundaryGap: false,
        data: labels,
        axisLine: { lineStyle: { color: hairline } },
        axisLabel: { color: muted, fontSize: 11 },
        axisTick: { show: false }
      },
      yAxis: {
        type: "value",
        max: yMax,
        splitLine: { lineStyle: { color: hairline } },
        axisLabel: { color: muted, fontSize: 11, formatter: `{value}${unit}` }
      },
      series: series.map((s, idx) => {
        const color = s.colorVar ? getVar(s.colorVar, palette[idx % palette.length]) : palette[idx % palette.length];
        return {
          name: s.name,
          type: "line",
          smooth: 0.25,
          showSymbol: false,
          data: s.data,
          lineStyle: { width: 2, color },
          itemStyle: { color },
          areaStyle: { color, opacity: 0.08 }
        };
      })
    });

    const ro = new ResizeObserver(() => chart.resize());
    ro.observe(el);
    return () => {
      ro.disconnect();
    };
  }, [labels, series, yMax, unit, derived]);

  useEffect(() => {
    return () => {
      chartRef.current?.dispose();
      chartRef.current = null;
    };
  }, []);

  return <div ref={containerRef} style={{ height }} className="w-full" />;
}
