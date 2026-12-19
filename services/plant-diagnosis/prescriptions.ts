/**
 * Bilingual agronomic prescriptions faithfully ported from
 * `/Users/sai/Tomato/tomato-leaf-classification/src/services/predictionService.ts`.
 *
 * Preserves the exact severity thresholds (confidence >= 80) and source
 * chemical/biological/cultural recommendations without inventing dosages.
 */

import type { Lang } from '@/constants/uzhavu-i18n';
import type { AgronomicPrescription, DiseaseClassId } from './types';

export function buildAgronomicPrescription(
  classId: DiseaseClassId,
  confidence: number,
  lang: Lang,
): AgronomicPrescription {
  const isHighConf = confidence >= 80;

  if (lang === 'en') {
    switch (classId) {
      case 'early_blight':
        return {
          severityLevel: isHighConf ? 'Moderate' : 'Mild',
          urgencyKey: 'immediate',
          chemicalTreatment: [
            'Chlorothalonil 75% WP (2.0 g/L water) or Mancozeb 75% WP (2.5 g/L water) as protective spray.',
            'Difenoconazole 25% EC (0.5 ml/L water) or Azoxystrobin (1.0 ml/L) for targeted curative intervention.',
          ],
          biologicalTreatment: [
            'Foliar spray with Bacillus subtilis or Trichoderma viride (5 g/L water).',
            'Cold-pressed Neem Seed Kernel Extract (NSKE 5%) to suppress fungal spore germination.',
          ],
          culturalPractices: [
            'Prune all lower leaves up to 25–30 cm from the ground to prevent soil splash inoculation.',
            'Switch from overhead sprinkler to drip irrigation to keep leaf surfaces dry.',
            'Maintain 60 cm row spacing to optimize canopy ventilation and reduce humidity.',
          ],
          dosageAdvice:
            'Prepare 400–500 L spray volume per acre. Ensure thorough coverage of both abaxial and adaxial leaf surfaces.',
          safetyPrecautions: [
            'Maintain a minimum 7-day Pre-Harvest Interval (PHI) after synthetic chemical application.',
            'Always wear protective goggles, respirator mask, and chemical-resistant gloves during mixing and spraying.',
          ],
        };

      case 'late_blight':
        return {
          severityLevel: isHighConf ? 'Severe' : 'Moderate',
          urgencyKey: 'immediate',
          chemicalTreatment: [
            'Metalaxyl-M + Mancozeb (Ridomil Gold 2.5 g/L water) applied immediately upon first visual lesion.',
            'Cymoxanil + Mancozeb (2.0 g/L water) or Dimethomorph 50% WP (1.0 g/L water) for systemic curative action.',
          ],
          biologicalTreatment: [
            'Copper hydroxide 77% WP (2.0 g/L water) as an organic-compliant protective barrier.',
            'Root zone soil inoculation with Trichoderma harzianum.',
          ],
          culturalPractices: [
            'Rogue, bag, and incinerate severely infected plants and dropped fruit immediately—never compost late blight tissue.',
            'Promote excellent field drainage and avoid working in wet foliage to prevent spore transport on tools and clothing.',
          ],
          dosageAdvice:
            'Apply 500 L spray volume per acre. Repeat at 7-day intervals if overcast, cool, humid conditions persist.',
          safetyPrecautions: [
            'Observe strict 14-day Pre-Harvest Interval (PHI).',
            'Do not apply during high midday winds to prevent spray drift to adjacent waterways or crops.',
          ],
        };

      case 'leaf_miner':
        return {
          severityLevel: isHighConf ? 'Moderate' : 'Mild',
          urgencyKey: 'moderate',
          chemicalTreatment: [
            'Spinosad 45% SC (0.3 ml/L water) or Emamectin Benzoate 5% SG (0.4 g/L water) targeting feeding larvae.',
            'Cyantraniliprole 10.26% OD (1.2 ml/L water) for prolonged systemic residual control.',
          ],
          biologicalTreatment: [
            'Deploy delta pheromone traps (Tuta absoluta specific, 10–12 traps/acre) for continuous adult population monitoring.',
            'Bio-pesticide foliar spray of Bacillus thuringiensis kurstaki (Bt, 1.5 g/L water).',
          ],
          culturalPractices: [
            'Manually pinch and crush active leaf galleries containing visible larvae.',
            'Install 40–50 mesh insect-proof netting in greenhouse vents and nursery production zones.',
          ],
          dosageAdvice:
            'Spray 400 L/acre during early morning hours (6:00–8:30 AM) when adult moths are active on upper foliage.',
          safetyPrecautions: [
            'Short 3-day Pre-Harvest Interval (PHI) for Spinosad.',
            'Avoid spraying during flowering periods when honeybees and natural pollinators are foraging.',
          ],
        };

      case 'spotted_wilt_virus':
        return {
          severityLevel: isHighConf ? 'Severe' : 'Moderate',
          urgencyKey: 'immediate',
          chemicalTreatment: [
            'Control thrips insect vectors: Acetamiprid 20% SP (0.2 g/L water) or Thiamethoxam 25% WG (0.3 g/L water).',
            'Note: Chemical sprays do NOT cure viral infections; targeted treatment suppresses the vector insect.',
          ],
          biologicalTreatment: [
            'Install yellow and blue sticky cards (15–20 traps/acre) to trap vectoring thrips.',
            'Foliar bio-control with Beauveria bassiana or Lecanicillium lecanii (5 g/L water).',
          ],
          culturalPractices: [
            'Promptly rogue (uproot and burn) all symptom-positive plants to prevent systemic spread to adjacent rows.',
            'Eradicate solanaceous weed hosts (e.g. nightshade, jimsonweed) along field perimeters.',
            'Utilize silver reflective plastic mulch to disorient thrips vectors.',
          ],
          dosageAdvice:
            'Direct 400 L/acre thrips vector spray to newly emerging terminal shoots and floral clusters.',
          safetyPrecautions: [
            'Sanitize all pruning shears and hands with 10% trisodium phosphate (TSP) or alcohol between plant inspections.',
          ],
        };

      case 'magnesium_deficiency':
        return {
          severityLevel: isHighConf ? 'Moderate' : 'Mild',
          urgencyKey: 'moderate',
          chemicalTreatment: [
            'Foliar spray with Magnesium Sulfate (Epsom Salt, MgSO4) at 10.0–15.0 g/L water.',
            'Soil application of Dolomitic limestone (50–100 kg/acre) if soil pH is acidic (< 6.0).',
          ],
          biologicalTreatment: [
            'Enrich soil organic matter with well-rotted vermicompost (2 tons/acre) to enhance cation exchange capacity.',
          ],
          culturalPractices: [
            'Inspect soil potassium and calcium levels to ensure excess K+ or Ca2+ is not antagonizing magnesium root uptake.',
            'Maintain consistent root zone moisture; drought triggers temporary localized magnesium starvation.',
          ],
          dosageAdvice:
            'Perform two foliar applications spaced 10 days apart during rapid vegetative and early fruit sizing stages.',
          safetyPrecautions: [
            'Non-hazardous agronomic salt. Apply during overcast morning hours to avoid leaf margin plasmolysis/burn.',
          ],
        };

      case 'nitrogen_deficiency':
        return {
          severityLevel: isHighConf ? 'Moderate' : 'Mild',
          urgencyKey: 'moderate',
          chemicalTreatment: [
            'Foliar spray with greenhouse-grade Calcium Nitrate (5.0 g/L water) for rapid chlorophyll recovery.',
            'Side-dress with balanced water-soluble NPK 19:19:19 or Ammonium Nitrate (20–25 kg/acre).',
          ],
          biologicalTreatment: [
            'Soil inoculation with nitrogen-fixing bio-fertilizers (Azotobacter or Azospirillum, 2 kg/acre).',
          ],
          culturalPractices: [
            'Mulch with leguminous crop residue or green manure to build stable organic nitrogen reserves.',
            'Optimize irrigation scheduling to prevent excessive leaching of nitrates below the active 30 cm root zone.',
          ],
          dosageAdvice:
            'Split nitrogen applications into weekly fertigation intervals (5–8 kg N/acre/week) matching growth phase.',
          safetyPrecautions: [
            'Do not over-apply nitrogen, as excessive vegetative growth softens plant tissue and heightens fungal susceptibility.',
          ],
        };

      case 'potassium_deficiency':
        return {
          severityLevel: isHighConf ? 'Moderate' : 'Mild',
          urgencyKey: 'moderate',
          chemicalTreatment: [
            'Foliar spray with Potassium Nitrate (KNO3 13:0:45) at 10.0 g/L water.',
            'Soil side-dressing with Sulfate of Potash (SOP 0:0:50) at 25–30 kg/acre.',
          ],
          biologicalTreatment: [
            'Soil application of Potash Mobilizing Bacteria (Frateuria aurantia, 2 kg/acre).',
          ],
          culturalPractices: [
            'Ensure adequate soil aeration and soil moisture, as roots require active respiration to pump potassium ions.',
            'Maintain balanced Ca:Mg:K ratio (ideal 65:15:5 of CEC).',
          ],
          dosageAdvice:
            'Spray twice during fruit set and early ripening when potassium physiological demand peaks.',
          safetyPrecautions: [
            'Avoid Muriate of Potash (MOP / KCl) in tomato crops due to chloride toxicity risk and fruit quality degradation.',
          ],
        };

      case 'healthy':
      default:
        return {
          severityLevel: 'Mild',
          urgencyKey: 'routine',
          chemicalTreatment: [
            'No chemical interventions required. Foliage exhibits vigorous chlorophyll distribution and cellular integrity.',
          ],
          biologicalTreatment: [
            'Proactive prophylactic bio-control: Monthly foliar spray with Pseudomonas fluorescens (5 g/L).',
          ],
          culturalPractices: [
            'Maintain regular soil moisture monitoring (target -20 to -30 kPa tensiometer reading).',
            'Inspect field canopy bi-weekly for early indicator symptoms on lower foliage.',
          ],
          dosageAdvice:
            'Routine irrigation: 2.5–3.5 L water per plant per day based on evapotranspiration.',
          safetyPrecautions: [
            'Maintain standard farm hygiene and clean nursery stock to preserve disease-free field status.',
          ],
        };
    }
  }

  // Tamil localized prescriptions matching exact source treatments and concentrations
  switch (classId) {
    case 'early_blight':
      return {
        severityLevel: isHighConf ? 'Moderate' : 'Mild',
        urgencyKey: 'immediate',
        chemicalTreatment: [
          'பாதுகாப்புத் தெளிப்பாக Chlorothalonil 75% WP (2.0 கிராம்/லி நீர்) அல்லது Mancozeb 75% WP (2.5 கிராம்/லி நீர்).',
          'குணப்படுத்தும் தெளிப்பாக Difenoconazole 25% EC (0.5 மி.லி/லி நீர்) அல்லது Azoxystrobin (1.0 மி.லி/லி).',
        ],
        biologicalTreatment: [
          'Bacillus subtilis அல்லது Trichoderma viride (5 கிராம்/லி நீர்) இலைத் தெளிப்பு.',
          'பூஞ்சை வித்து முளைப்பதைத் தடுக்க குளிர்-அழுத்த வேப்பங்கொட்டைச் சாறு (NSKE 5%).',
        ],
        culturalPractices: [
          'மண் தெறிப்புத் தொற்றைத் தடுக்க தரையிலிருந்து 25–30 செ.மீ உயரம் வரை உள்ள கீழ் இலைகளைக் கத்தரிக்கவும்.',
          'இலைப் பரப்பை உலர்வாக வைத்திருக்க மேல்நிலைத் தெளிப்புக்குப் பதிலாக சொட்டு நீர்ப்பாசனத்தைப் பயன்படுத்தவும்.',
          'காற்றோட்டத்தை மேம்படுத்தவும் ஈரப்பதத்தைக் குறைக்கவும் 60 செ.மீ வரிசை இடைவெளியைப் பராமரிக்கவும்.',
        ],
        dosageAdvice:
          'ஏக்கருக்கு 400–500 லிட்டர் தெளிப்புக் கரைசல் தயாரிக்கவும். இலையின் மேல் மற்றும் அடிப் பரப்புகளில் நன்கு படுமாறு தெளிக்கவும்.',
        safetyPrecautions: [
          'செயற்கை இரசாயனத் தெளிப்புக்குப் பிறகு குறைந்தது 7 நாட்கள் அறுவடைக்கு முந்தைய இடைவெளியை (PHI) கடைப்பிடிக்கவும்.',
          'கலக்கும் போதும் தெளிக்கும் போதும் பாதுகாப்புக் கண்ணாடி, முகக்கவசம் மற்றும் கையுறைகளை அணியவும்.',
        ],
      };

    case 'late_blight':
      return {
        severityLevel: isHighConf ? 'Severe' : 'Moderate',
        urgencyKey: 'immediate',
        chemicalTreatment: [
          'முதல் அறிகுறி தெரிந்தவுடன் Metalaxyl-M + Mancozeb (Ridomil Gold 2.5 கிராம்/லி நீர்) தெளிக்கவும்.',
          'உள்ளுறுஞ்சி குணப்படுத்த Cymoxanil + Mancozeb (2.0 கிராம்/லி நீர்) அல்லது Dimethomorph 50% WP (1.0 கிராம்/லி நீர்).',
        ],
        biologicalTreatment: [
          'இயற்கை இணக்கப் பாதுகாப்புத் தடையாக Copper hydroxide 77% WP (2.0 கிராம்/லி நீர்).',
          'வேர் மண்டலத்தில் Trichoderma harzianum மண்ணில் இடுதல்.',
        ],
        culturalPractices: [
          'கடுமையாகப் பாதிக்கப்பட்ட செடிகளையும் உதிர்ந்த காய்களையும் உடனே பிடுங்கிப் பையில் இட்டு எரிக்கவும் — உரமாகப் பயன்படுத்த வேண்டாம்.',
          'வயல் வடிகால் வசதியைச் சீராக்கவும்; ஈரமான இலைகளில் வேலை செய்வதைத் தவிர்க்கவும்.',
        ],
        dosageAdvice:
          'ஏக்கருக்கு 500 லிட்டர் கரைசல் தெளிக்கவும். குளிர்ந்த மேகமூட்டமான ஈரப்பதம் தொடர்ந்தால் 7 நாட்களுக்குப் பின் மீண்டும் தெளிக்கவும்.',
        safetyPrecautions: [
          'கட்டாயம் 14 நாட்கள் அறுவடைக்கு முந்தைய இடைவெளியை (PHI) கடைப்பிடிக்கவும்.',
          'பக்கத்துப் பயிர்கள் அல்லது நீர்நிலைகளில் சிதறாதவாறு மதியக் காற்று வீசும் நேரத்தில் தெளிக்க வேண்டாம்.',
        ],
      };

    case 'leaf_miner':
      return {
        severityLevel: isHighConf ? 'Moderate' : 'Mild',
        urgencyKey: 'moderate',
        chemicalTreatment: [
          'இலைக்குள் உண்ணும் புழுக்களைக் கட்டுப்படுத்த Spinosad 45% SC (0.3 மி.லி/லி நீர்) அல்லது Emamectin Benzoate 5% SG (0.4 கிராம்/லி நீர்).',
          'நீடித்த கட்டுப்பாட்டிற்கு Cyantraniliprole 10.26% OD (1.2 மி.லி/லி நீர்).',
        ],
        biologicalTreatment: [
          'முதிர் அந்துப்பூச்சிகளைக் கண்காணிக்க ஏக்கருக்கு 10–12 Tuta absoluta டெல்டா இனக்கவர்ச்சிப் பொறிகள் (pheromone traps) வைக்கவும்.',
          'Bacillus thuringiensis kurstaki (Bt, 1.5 கிராம்/லி நீர்) உயிரியல் பூச்சிக்கொல்லித் தெளிப்பு.',
        ],
        culturalPractices: [
          'உயிருள்ள புழுக்கள் தெரியும் இலைச் சுரங்கங்களைக் கையால் நசுக்கி அழிக்கவும்.',
          'பசுமைக்குடில் மற்றும் நாற்றங்கால் பகுதிகளில் 40–50 மெஷ் பூச்சித் தடுப்பு வலை அமைக்கவும்.',
        ],
        dosageAdvice:
          'அந்துப்பூச்சிகள் சுறுசுறுப்பாக இருக்கும் அதிகாலை நேரத்தில் (காலை 6:00–8:30) ஏக்கருக்கு 400 லிட்டர் தெளிக்கவும்.',
        safetyPrecautions: [
          'Spinosad மருந்திற்கு குறுகிய 3-நாள் அறுவடை இடைவெளி (PHI) உள்ளது.',
          'தேனீக்கள் மற்றும் மகரந்தச் சேர்க்கை பூச்சிகள் உலாவும் பூக்கும் நேரத்தில் தெளிப்பதைத் தவிர்க்கவும்.',
        ],
      };

    case 'spotted_wilt_virus':
      return {
        severityLevel: isHighConf ? 'Severe' : 'Moderate',
        urgencyKey: 'immediate',
        chemicalTreatment: [
          'வைரஸ் பரப்பும் இலைப்பேன் (thrips) கட்டுப்பாட்டிற்கு: Acetamiprid 20% SP (0.2 கிராம்/லி நீர்) அல்லது Thiamethoxam 25% WG (0.3 கிராம்/லி நீர்).',
          'குறிப்பு: இரசாயனத் தெளிப்பு வைரஸைக் குணப்படுத்தாது; நோய் பரப்பும் பூச்சிகளை மட்டுமே கட்டுப்படுத்தும்.',
        ],
        biologicalTreatment: [
          'இலைப்பேன்களைப் பிடிக்க ஏக்கருக்கு 15–20 மஞ்சள் மற்றும் நீல ஒட்டும் அட்டைப் பொறிகள் (sticky traps) அமைக்கவும்.',
          'Beauveria bassiana அல்லது Lecanicillium lecanii (5 கிராம்/லி நீர்) உயிரியல் தெளிப்பு.',
        ],
        culturalPractices: [
          'அடுத்த வரிசைகளுக்குப் பரவாமல் தடுக்க அறிகுறி உள்ள செடிகளை உடனே வேரோடு பிடுங்கி அழிக்கவும்.',
          'வயல் வரப்புகளில் உள்ள Solanaceous களைச் செடிகளை அகற்றவும்.',
          'இலைப்பேன்களைத் திசைதிருப்ப வெள்ளி பிரதிபலிப்பு பிளாஸ்டிக் தரைவிரிப்பு (silver reflective mulch) பயன்படுத்தவும்.',
        ],
        dosageAdvice:
          'ஏக்கருக்கு 400 லிட்டர் இலைப்பேன் கட்டுப்பாட்டுத் தெளிப்பைப் புதிய நுனிக் குருத்துகள் மற்றும் பூங்கொத்துகளில் செலுத்தவும்.',
        safetyPrecautions: [
          'செடிகளை ஆய்வு செய்யும்போது கத்தரிக்கோல் மற்றும் கைகளை 10% TSP அல்லது ஆல்கஹால் கொண்டு சுத்தம் செய்யவும்.',
        ],
      };

    case 'magnesium_deficiency':
      return {
        severityLevel: isHighConf ? 'Moderate' : 'Mild',
        urgencyKey: 'moderate',
        chemicalTreatment: [
          'மெக்னீசியம் சல்பேட் (Epsom Salt, MgSO4) 10.0–15.0 கிராம்/லி நீர் இலை வழித் தெளிப்பு.',
          'மண் அமிலத்தன்மை (pH < 6.0) இருந்தால் டோலமைட் சுண்ணாம்பு (ஏக்கருக்கு 50–100 கிலோ) மண்ணில் இடவும்.',
        ],
        biologicalTreatment: [
          'மண் சத்துப் பரிமாற்றத்தை அதிகரிக்க நன்கு மக்கிய மண்புழு உரம் (ஏக்கருக்கு 2 டன்) இடவும்.',
        ],
        culturalPractices: [
          'அதிக பொட்டாசியம் அல்லது கால்சியம் மெக்னீசியம் உறிஞ்சுதலைத் தடுக்கிறதா என்பதை மண் பரிசோதனை மூலம் சரிபார்க்கவும்.',
          'வேர் மண்டலத்தில் சீரான ஈரப்பதத்தைப் பராமரிக்கவும்; வறட்சி தற்காலிக மெக்னீசியம் குறைபாட்டை அதிகரிக்கும்.',
        ],
        dosageAdvice:
          'விரைவான வளர்ச்சி மற்றும் ஆரம்பக் காய் பிடிப்புப் பருவத்தில் 10 நாட்கள் இடைவெளியில் இருமுறை இலைத் தெளிப்பு செய்யவும்.',
        safetyPrecautions: [
          'ஆபத்தில்லாத உப்பு; இலை விளிம்பு கருகலைத் தவிர்க்க மேகமூட்டமான காலை நேரத்தில் தெளிக்கவும்.',
        ],
      };

    case 'nitrogen_deficiency':
      return {
        severityLevel: isHighConf ? 'Moderate' : 'Mild',
        urgencyKey: 'moderate',
        chemicalTreatment: [
          'பச்சையம் விரைவில் மீள Calcium Nitrate (5.0 கிராம்/லி நீர்) இலை வழித் தெளிப்பு.',
          'நீரில் கரையும் NPK 19:19:19 அல்லது Ammonium Nitrate (ஏக்கருக்கு 20–25 கிலோ) பக்க உரமாக இடவும்.',
        ],
        biologicalTreatment: [
          'நைட்ரஜன் நிலைநிறுத்தும் Azotobacter அல்லது Azospirillum உயிர் உரங்கள் (ஏக்கருக்கு 2 கிலோ) மண்ணில் இடவும்.',
        ],
        culturalPractices: [
          'நிலையான கரிம நைட்ரஜன் வளத்தை அதிகரிக்கப் பயறு வகைத் தழை அல்லது பசுந்தாள் உர மூடாக்கு இடவும்.',
          '30 செ.மீ வேர் மண்டலத்திற்குக் கீழ் நைட்ரேட் கசிந்து வீணாகாதவாறு நீர்ப்பாசனத்தைச் சீராக்கவும்.',
        ],
        dosageAdvice:
          'வளர்ச்சிப் பருவத்திற்கேற்ப வாராந்திர உரப்பாசனமாக (ஏக்கருக்கு வாரம் 5–8 கிலோ N) பிரித்து வழங்கவும்.',
        safetyPrecautions: [
          'அதிகப்படியாக நைட்ரஜன் இட வேண்டாம்; அதிகத் தழை வளர்ச்சி இலைகளை மென்மையாக்கிப் பூஞ்சை நோய் அபாயத்தை அதிகரிக்கும்.',
        ],
      };

    case 'potassium_deficiency':
      return {
        severityLevel: isHighConf ? 'Moderate' : 'Mild',
        urgencyKey: 'moderate',
        chemicalTreatment: [
          'Potassium Nitrate (KNO3 13:0:45) 10.0 கிராம்/லி நீர் இலை வழித் தெளிப்பு.',
          'Sulfate of Potash (SOP 0:0:50) ஏக்கருக்கு 25–30 கிலோ மண்ணில் பக்க உரமாக இடவும்.',
        ],
        biologicalTreatment: [
          'பொட்டாசியம் கரைக்கும் பாக்டீரியா (Frateuria aurantia, ஏக்கருக்கு 2 கிலோ) மண்ணில் இடவும்.',
        ],
        culturalPractices: [
          'வேர்கள் பொட்டாசியம் அயனிகளை உறிஞ்சத் தேவையான மண் காற்றோட்டம் மற்றும் ஈரப்பதத்தை உறுதி செய்யவும்.',
          'சமநிலையான Ca:Mg:K விகிதத்தை (65:15:5 CEC) பராமரிக்கவும்.',
        ],
        dosageAdvice:
          'பொட்டாசியம் தேவை உச்சத்தில் இருக்கும் காய் பிடிப்பு மற்றும் ஆரம்பப் பழுப்புப் பருவத்தில் இருமுறை தெளிக்கவும்.',
        safetyPrecautions: [
          'குளோரைடு நச்சுத்தன்மை மற்றும் காய் தரக் குறைவைத் தவிர்க்க தக்காளியில் MOP (KCl) பயன்படுத்துவதைத் தவிர்க்கவும்.',
        ],
      };

    case 'healthy':
    default:
      return {
        severityLevel: 'Mild',
        urgencyKey: 'routine',
        chemicalTreatment: [
          'இரசாயன மருந்து எதுவும் தேவையில்லை. இலைகள் ஆரோக்கியமான பச்சையம் மற்றும் திசு அமைப்பைக் கொண்டுள்ளன.',
        ],
        biologicalTreatment: [
          'முன்னெச்சரிக்கை உயிரியல் பாதுகாப்பு: மாதந்தோறும் Pseudomonas fluorescens (5 கிராம்/லி) இலைத் தெளிப்பு.',
        ],
        culturalPractices: [
          'வழக்கமான மண் ஈரப்பதக் கண்காணிப்பைத் தொடரவும் (இலக்கு -20 முதல் -30 kPa).',
          'ஆரம்ப அறிகுறிகளைக் கண்டறிய இரண்டு வாரங்களுக்கு ஒருமுறை கீழ் இலைகளை ஆய்வு செய்யவும்.',
        ],
        dosageAdvice:
          'வழக்கமான நீர்ப்பாசனம்: ஆவியாதல் விகிதத்திற்கேற்ப ஒரு செடிக்கு நாளொன்றுக்கு 2.5–3.5 லிட்டர் நீர்.',
        safetyPrecautions: [
          'நோயற்ற வயல் நிலையைத் தக்கவைக்கத் தூய்மையான நாற்றுகள் மற்றும் நிலையான வயல் சுகாதாரத்தைப் பராமரிக்கவும்.',
        ],
      };
  }
}
