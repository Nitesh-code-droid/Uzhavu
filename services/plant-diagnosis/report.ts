/**
 * Mobile & Web diagnostic report generator and exporter using expo-print,
 * expo-sharing, and React Native Share fallback.
 */

import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { Platform, Share } from 'react-native';

import type { Lang } from '@/constants/uzhavu-i18n';
import { PLANT_DIAGNOSIS_STRINGS } from '@/constants/plant-diagnosis-i18n';
import { buildAgronomicPrescription } from './prescriptions';
import type { DiagnosisResult, DiseaseClassId } from './types';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function resolvePrimaryInfo(result: DiagnosisResult): {
  classId: DiseaseClassId;
  confidence: number;
  modelSummary: string;
} {
  if (result.kind === 'single') {
    return {
      classId: result.classId,
      confidence: result.confidence,
      modelSummary: `${result.modelName} (${result.latencyMs.toFixed(1)} ms)`,
    };
  }
  return {
    classId: result.consensus.consensusClassId ?? 'early_blight',
    confidence: result.consensus.averageConfidence,
    modelSummary: `4-Model Ensemble (${result.consensus.agreementRatio}, ${result.consensus.totalLatencyMs.toFixed(1)} ms)`,
  };
}

export function buildReportHtml(
  result: DiagnosisResult,
  imageSrc: string | null,
  lang: Lang,
): string {
  const strings = PLANT_DIAGNOSIS_STRINGS[lang];
  const primary = resolvePrimaryInfo(result);
  const disease = strings.classes[primary.classId];
  const prescription = buildAgronomicPrescription(primary.classId, primary.confidence, lang);

  const probs =
    result.kind === 'single' ? result.probabilities : result.consensusProbabilities;
  const leafImg = result.gradcamInputBase64 || imageSrc || '';
  const gradcamImg = result.gradcamOverlayBase64 || '';

  const probRows = probs
    .map((p) => {
      const clsName = p.classId && p.classId in strings.classes
        ? strings.classes[p.classId as DiseaseClassId].name
        : p.className;
      return `<tr>
        <td>${escapeHtml(clsName)}</td>
        <td style="text-align:right;font-weight:700;">${p.probability.toFixed(1)}%</td>
      </tr>`;
    })
    .join('');

  const ensembleRows =
    result.kind === 'ensemble'
      ? `<h3>${escapeHtml(strings.individualModelsTitle)}</h3>
         <table>
           <tr><th>Model</th><th>Prediction</th><th style="text-align:right;">Confidence</th><th style="text-align:right;">Latency</th></tr>
           ${result.models
             .map(
               (m) => `<tr>
                 <td>${escapeHtml(m.modelName)}</td>
                 <td>${escapeHtml(strings.classes[m.classId].name)}</td>
                 <td style="text-align:right;">${m.confidence.toFixed(1)}%</td>
                 <td style="text-align:right;">${m.latencyMs.toFixed(1)} ms</td>
               </tr>`,
             )
             .join('')}
         </table>`
      : '';

  const listItems = (arr: string[]) =>
    arr.map((item) => `<li>${escapeHtml(item)}</li>`).join('');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(strings.reportModalTitle)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Noto Sans Tamil", sans-serif; color: #3A1A0C; background: #FFF8EE; padding: 24px; line-height: 1.5; }
    .header { border-bottom: 2px solid #3A1A0C; padding-bottom: 12px; margin-bottom: 18px; }
    .eyebrow { color: #C95A0B; font-size: 11px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; }
    h1 { margin: 4px 0; font-size: 20px; }
    .meta { font-size: 12px; color: #5A2C14; }
    .hero { background: #FFFFFF; border: 2px solid #3A1A0C; border-radius: 12px; padding: 14px; margin-bottom: 16px; }
    .badge { display: inline-block; background: #2F5D3A; color: #FFFFFF; padding: 3px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; }
    .images { display: flex; gap: 12px; margin: 14px 0; }
    .img-box { flex: 1; background: #FFFFFF; border: 2px solid #3A1A0C; border-radius: 10px; padding: 8px; text-align: center; }
    .img-box img { width: 100%; max-width: 240px; border-radius: 6px; }
    .img-cap { font-size: 11px; font-weight: 700; margin-top: 6px; }
    h3 { font-size: 14px; margin: 16px 0 6px; color: #3A1A0C; border-bottom: 1px solid #F1E3D3; padding-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; background: #FFFFFF; border: 1.5px solid #3A1A0C; font-size: 12px; }
    th, td { border-bottom: 1px solid #F1E3D3; padding: 6px 8px; text-align: left; }
    ul { margin: 4px 0 10px 18px; padding: 0; font-size: 12px; }
    .disclaimer { background: #FFF4F1; border: 2px solid #7A1F2B; border-radius: 10px; padding: 10px 12px; font-size: 11px; margin-top: 16px; }
  </style>
</head>
<body>
  <div class="header">
    <div class="eyebrow">${escapeHtml(strings.eyebrow)}</div>
    <h1>${escapeHtml(strings.reportModalTitle)}</h1>
    <div class="meta">${escapeHtml(new Date(result.timestamp).toLocaleString())} · ${escapeHtml(primary.modelSummary)}</div>
  </div>

  <div class="hero">
    <span class="badge">${escapeHtml(strings.categoryLabels[disease.type])}</span>
    <h2 style="margin:8px 0 4px;">${escapeHtml(disease.name)}</h2>
    ${disease.scientificName ? `<div style="font-style:italic;font-size:12px;">${escapeHtml(disease.scientificName)}</div>` : ''}
    <div style="margin-top:8px;font-size:13px;">
      <strong>${escapeHtml(strings.confidenceLabel)}:</strong> ${primary.confidence.toFixed(1)}%
      ${result.kind === 'ensemble' ? ` · <strong>${escapeHtml(strings.agreementLabel)}:</strong> ${escapeHtml(result.consensus.agreementRatio)}` : ''}
    </div>
    <p style="font-size:12px;margin:8px 0 0;">${escapeHtml(disease.shortDescription)}</p>
  </div>

  ${
    leafImg || gradcamImg
      ? `<div class="images">
          ${leafImg ? `<div class="img-box"><img src="${leafImg}" /><div class="img-cap">${escapeHtml(strings.splitOriginalLabel)}</div></div>` : ''}
          ${gradcamImg ? `<div class="img-box"><img src="${gradcamImg}" /><div class="img-cap">${escapeHtml(strings.splitOverlayLabel)}</div></div>` : ''}
        </div>`
      : ''
  }

  ${ensembleRows}

  <h3>${escapeHtml(strings.probabilitiesTitle)}</h3>
  <table>${probRows}</table>

  <h3>${escapeHtml(strings.prescriptionTitle)} (${escapeHtml(strings.severityMap[prescription.severityLevel])})</h3>
  <p style="font-size:12px;"><strong>${escapeHtml(strings.urgencyLabel)}:</strong> ${escapeHtml(strings.urgencyMap[prescription.urgencyKey])}</p>
  <p style="font-size:12px;"><strong>${escapeHtml(strings.chemicalTitle)}</strong></p>
  <ul>${listItems(prescription.chemicalTreatment)}</ul>
  <p style="font-size:12px;"><strong>${escapeHtml(strings.biologicalTitle)}</strong></p>
  <ul>${listItems(prescription.biologicalTreatment)}</ul>
  <p style="font-size:12px;"><strong>${escapeHtml(strings.culturalTitle)}</strong></p>
  <ul>${listItems(prescription.culturalPractices)}</ul>
  <p style="font-size:12px;"><strong>${escapeHtml(strings.dosageTitle)}:</strong> ${escapeHtml(prescription.dosageAdvice)}</p>
  <p style="font-size:12px;"><strong>${escapeHtml(strings.safetyTitle)}</strong></p>
  <ul>${listItems(prescription.safetyPrecautions)}</ul>

  <div class="disclaimer">
    <strong>${escapeHtml(strings.agronomicDisclaimerTitle)}:</strong>
    ${escapeHtml(strings.agronomicDisclaimerBody)}
  </div>
</body>
</html>`;
}

export async function exportDiagnosticPdf(
  result: DiagnosisResult,
  imageSrc: string | null,
  lang: Lang,
): Promise<void> {
  const html = buildReportHtml(result, imageSrc, lang);
  if (Platform.OS === 'web') {
    await Print.printAsync({ html });
    return;
  }

  const { uri } = await Print.printToFileAsync({ html });
  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: PLANT_DIAGNOSIS_STRINGS[lang].reportModalTitle,
      UTI: 'com.adobe.pdf',
    });
  } else {
    await Print.printAsync({ html });
  }
}

export async function shareDiagnosticTextSummary(
  result: DiagnosisResult,
  lang: Lang,
): Promise<void> {
  const strings = PLANT_DIAGNOSIS_STRINGS[lang];
  const primary = resolvePrimaryInfo(result);
  const disease = strings.classes[primary.classId];
  const prescription = buildAgronomicPrescription(primary.classId, primary.confidence, lang);

  const lines = [
    `${strings.reportModalTitle}`,
    `${disease.name} (${primary.confidence.toFixed(1)}%)`,
    `${primary.modelSummary}`,
    '',
    `${strings.severityLabel}: ${strings.severityMap[prescription.severityLevel]}`,
    `${strings.urgencyLabel}: ${strings.urgencyMap[prescription.urgencyKey]}`,
    '',
    ...prescription.culturalPractices.slice(0, 2).map((c) => `• ${c}`),
    '',
    strings.agronomicDisclaimerBody,
  ];

  await Share.share({
    title: strings.reportModalTitle,
    message: lines.join('\n'),
  });
}
