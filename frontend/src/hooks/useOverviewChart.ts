import { init, graphic, type ECharts } from "echarts";
import { onMounted, onUnmounted, ref } from "vue";

function readCssToken(name: string, fallback: string): string {
  if (typeof window === "undefined" || !document?.body) return fallback;
  const val = getComputedStyle(document.body).getPropertyValue(name).trim();
  return val || fallback;
}

function getChartPalette() {
  const seriesColor = readCssToken("--chart-1", "#5b8def");
  const ink = readCssToken("--ink", "#141414");
  const muted = readCssToken("--text-muted", "#707070");
  const hairline = readCssToken("--hairline", "#e0e0e0");
  const surface = readCssToken("--surface-base", "#f3f3f3");
  return { seriesColor, ink, muted, hairline, surface };
}

export function useSimpleChart(dom: string) {
  let chart = ref<ECharts>();

  onMounted(() => {
    chart.value = init(document.getElementById(dom));
    chart.value.setOption(getSimpleChartDefaultOption());
  });

  onUnmounted(() => {
    chart.value?.dispose();
    chart.value = undefined;
  });

  return {
    instance: chart,
    setOption: (v: any) => chart.value?.setOption(v)
  };
}

export function useOverviewChart(dom: string) {
  let chart = ref<ECharts>();

  onMounted(() => {
    chart.value = init(document.getElementById(dom));
    chart.value.setOption(getChartDefaultOption());
  });

  onUnmounted(() => {
    chart.value?.dispose();
    chart.value = undefined;
  });

  return {
    instance: chart,
    setOption: (v: any) => chart.value?.setOption(v)
  };
}

function getChartDefaultOption() {
  const { seriesColor, ink, muted, hairline, surface } = getChartPalette();
  return {
    tooltip: {
      trigger: "axis",
      backgroundColor: surface,
      borderColor: hairline,
      borderWidth: 1,
      padding: [6, 10],
      textStyle: {
        color: ink,
        fontSize: 12
      },
      axisPointer: {
        type: "line",
        lineStyle: {
          color: hairline,
          width: 1,
          type: "dashed"
        }
      },
      formatter: (params: any) => {
        const p = Array.isArray(params) ? params[0] : params;
        const data = p.data;
        const val =
          typeof data === "object" && data !== null && !Array.isArray(data)
            ? (data as Record<string, unknown>).value ?? (data as Record<string, unknown>).runningInstance
            : Array.isArray(p.value)
              ? p.value[1]
              : p.value;
        const xVal =
          typeof data === "object" && data !== null && !Array.isArray(data)
            ? (data as Record<string, unknown>).time
            : p.axisValue;
        const num = Number(val);
        const displayVal = Number.isInteger(num) ? num : num.toFixed(1);
        return `<span style="color:${muted};font-size:11px">${xVal}</span><br/><span style="font-weight:600;font-size:13px;color:${ink}">${displayVal}</span>`;
      }
    },
    grid: {
      show: false,
      borderWidth: 0,
      top: 8,
      bottom: 30,
      left: 34,
      right: 8
    },
    xAxis: {
      type: "category",
      show: true,
      axisLabel: {
        fontSize: 10,
        color: muted,
        margin: 4
      },
      axisLine: { show: true, lineStyle: { color: hairline } },
      axisTick: { show: false }
    },
    yAxis: {
      type: "value",
      min: 0,
      max: 100,
      show: true,
      minInterval: 1,
      axisLabel: {
        formatter: "{value}",
        fontSize: 10,
        color: muted,
        margin: 4
      },
      splitLine: {
        show: true,
        lineStyle: {
          color: hairline,
          type: "dashed",
          width: 1
        }
      },
      axisLine: { show: false },
      axisTick: { show: false }
    },
    series: [
      {
        type: "line",
        smooth: 0.6,
        smoothMonotone: "x",
        showSymbol: false,
        lineStyle: {
          color: seriesColor,
          width: 1.5
        },
        areaStyle: {
          color: new graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: `${seriesColor}40` },
            { offset: 1, color: `${seriesColor}00` }
          ])
        }
      }
    ]
  };
}

function getSimpleChartDefaultOption() {
  const { seriesColor, ink, muted, hairline, surface } = getChartPalette();
  return {
    tooltip: {
      trigger: "axis",
      backgroundColor: surface,
      borderColor: hairline,
      borderWidth: 1,
      padding: [6, 10],
      textStyle: {
        color: ink,
        fontSize: 12
      },
      axisPointer: {
        type: "line",
        lineStyle: {
          color: hairline,
          width: 1,
          type: "dashed"
        }
      },
      formatter: (params: any) => {
        const p = Array.isArray(params) ? params[0] : params;
        const data = p.data;
        const val =
          typeof data === "object" && data !== null && !Array.isArray(data)
            ? data.value
            : Array.isArray(p.value)
              ? p.value[1]
              : p.value;
        const xVal =
          typeof data === "object" && data !== null && !Array.isArray(data)
            ? data.time
            : p.axisValue;
        return `<span style="color:${muted};font-size:11px">#${xVal}</span><br/><span style="font-weight:600;font-size:13px;color:${ink}">${Number(val).toFixed(1)}<span style="font-size:11px;font-weight:400;margin-left:1px">%</span></span>`;
      }
    },
    grid: {
      show: false,
      borderWidth: 0,
      top: 6,
      bottom: 4,
      left: 34,
      right: 6
    },
    xAxis: { type: "category", show: false },
    yAxis: {
      type: "value",
      min: 0,
      max: 100,
      show: true,
      interval: 50,
      axisLabel: {
        formatter: "{value}%",
        fontSize: 10,
        color: muted,
        margin: 4
      },
      splitLine: {
        show: true,
        lineStyle: {
          color: hairline,
          type: "dashed",
          width: 1
        }
      },
      axisLine: { show: false },
      axisTick: { show: false }
    },
    series: [
      {
        type: "line",
        smooth: 0.6,
        smoothMonotone: "x",
        showSymbol: false,
        lineStyle: {
          color: seriesColor,
          width: 1.5
        },
        areaStyle: {
          color: new graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: `${seriesColor}40` },
            { offset: 1, color: `${seriesColor}00` }
          ])
        }
      }
    ]
  };
}
