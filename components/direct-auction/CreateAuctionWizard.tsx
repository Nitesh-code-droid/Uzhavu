import * as ImagePicker from 'expo-image-picker';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { CommodityIcon } from '@/components/market';
import { AUCTION_STRINGS } from '@/constants/auction-i18n';
import { border, colors, fonts, hardShadow, radius, spacing } from '@/constants/uzhavu-theme';
import { useLanguage } from '@/hooks/use-language';
import {
  COMMODITIES,
  MANDI_MARKETS,
  getCommodityById,
  type CommodityId,
  type MandiId,
  type MandiPriceRecord,
} from '@/services/market';
import {
  buildProduceQualityAssessment,
  computeAuctionReadinessScore,
  computePriceAdvisorFromRecords,
  type AuctionListing,
  type CreateAuctionDraft,
  type FarmerQualityGrade,
  type PickupPreference,
  type QualityChecklistKey,
} from '@/services/auction';

interface CreateAuctionWizardProps {
  initialCommodityId?: CommodityId;
  initialMandiId?: MandiId;
  allMarketRecords: MandiPriceRecord[];
  onPublish: (draft: CreateAuctionDraft) => AuctionListing;
  onCreatedOpenRoom: (listing: AuctionListing) => void;
}

const CHECKLIST_KEYS: QualityChecklistKey[] = [
  'clean_uniform',
  'minimal_blemish',
  'fresh_harvest',
  'sorted_lot',
];

const GRADE_KEYS: FarmerQualityGrade[] = ['A', 'B', 'C'];
const PICKUP_KEYS: PickupPreference[] = ['farm_pickup', 'mandi_drop', 'buyer_arranged'];
const DURATION_OPTIONS = [5, 15, 30, 60];

export function CreateAuctionWizard({
  initialCommodityId = 'tomato',
  initialMandiId = 'oddanchatram',
  allMarketRecords,
  onPublish,
  onCreatedOpenRoom,
}: CreateAuctionWizardProps) {
  const { lang } = useLanguage();
  const s = AUCTION_STRINGS[lang];

  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [commodityId, setCommodityId] = useState<CommodityId>(initialCommodityId);
  const [referenceMandiId, setReferenceMandiId] = useState<MandiId>(initialMandiId);

  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageDims, setImageDims] = useState<{ width?: number; height?: number }>({});
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);

  const [quantityText, setQuantityText] = useState('10');
  const [harvestDate, setHarvestDate] = useState('2026-12-19');
  const [locationName, setLocationName] = useState('Oddanchatram');
  const [district, setDistrict] = useState('Dindigul');
  const [sellerName, setSellerName] = useState('Demo Farmer');
  const [description, setDescription] = useState('Clean harvested lot packed in breathable crates.');

  const [checklist, setChecklist] = useState<QualityChecklistKey[]>([
    'clean_uniform',
    'fresh_harvest',
    'sorted_lot',
  ]);
  const [grade, setGrade] = useState<FarmerQualityGrade>('A');

  const [startingBidText, setStartingBidText] = useState('2500');
  const [reserveText, setReserveText] = useState('2700');
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [minIncrementText, setMinIncrementText] = useState('50');
  const [pickupPreference, setPickupPreference] = useState<PickupPreference>('farm_pickup');

  useEffect(() => {
    setCommodityId(initialCommodityId);
  }, [initialCommodityId]);

  useEffect(() => {
    setReferenceMandiId(initialMandiId);
  }, [initialMandiId]);

  const commodity = getCommodityById(commodityId);
  const quantityNum = Math.max(0.5, Number(quantityText.replace(/[^0-9.]/g, '')) || 1);

  const relevantRecords = useMemo(
    () => allMarketRecords.filter((r) => r.commodityId === commodityId),
    [allMarketRecords, commodityId],
  );

  const advisor = useMemo(
    () =>
      computePriceAdvisorFromRecords({
        commodityId,
        referenceMandiId,
        records: relevantRecords,
        quantityUnits: quantityNum,
        grade,
      }),
    [commodityId, referenceMandiId, relevantRecords, quantityNum, grade],
  );

  // Sync suggested starting bid & increment automatically when commodity/mandi/grade changes
  useEffect(() => {
    setStartingBidText(String(advisor.suggestedStartingBid));
    setMinIncrementText(String(advisor.minIncrementSuggested));
    setReserveText(String(advisor.mandiModalPrice));
  }, [advisor.suggestedStartingBid, advisor.minIncrementSuggested, advisor.mandiModalPrice]);

  const qualityAssessment = useMemo(
    () =>
      buildProduceQualityAssessment({
        hasPhoto: Boolean(imageUri),
        imageWidth: imageDims.width,
        imageHeight: imageDims.height,
        checklist,
        farmerConfirmedGrade: grade,
      }),
    [imageUri, imageDims.width, imageDims.height, checklist, grade],
  );

  const draft: CreateAuctionDraft = useMemo(
    () => ({
      commodityId,
      referenceMandiId,
      imageUri,
      imageWidth: imageDims.width,
      imageHeight: imageDims.height,
      quantityUnits: quantityNum,
      harvestDate,
      locationName,
      district,
      description,
      checklist,
      farmerConfirmedGrade: grade,
      startingBidPerUnit: Number(startingBidText.replace(/[^0-9.]/g, '')) || advisor.suggestedStartingBid,
      reservePricePerUnit: reserveText.trim()
        ? Number(reserveText.replace(/[^0-9.]/g, '')) || null
        : null,
      durationMinutes,
      minBidIncrement: Math.max(10, Number(minIncrementText.replace(/[^0-9.]/g, '')) || 25),
      pickupPreference,
      contactPreference: 'app_demo',
      sellerName,
    }),
    [
      commodityId,
      referenceMandiId,
      imageUri,
      imageDims.width,
      imageDims.height,
      quantityNum,
      harvestDate,
      locationName,
      district,
      description,
      checklist,
      grade,
      startingBidText,
      advisor.suggestedStartingBid,
      reserveText,
      durationMinutes,
      minIncrementText,
      pickupPreference,
      sellerName,
    ],
  );

  const readiness = useMemo(
    () => computeAuctionReadinessScore(draft, advisor.mandiModalPrice),
    [draft, advisor.mandiModalPrice],
  );

  const pickImage = async (fromCamera: boolean) => {
    setMediaNotice(null);
    try {
      if (fromCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          setMediaNotice('Camera permission unavailable — you can still pick a photo or use sample badge.');
          return;
        }
        const res = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          quality: 0.75,
        });
        if (!res.canceled && res.assets[0]) {
          setImageUri(res.assets[0].uri);
          setImageDims({ width: res.assets[0].width, height: res.assets[0].height });
        }
      } else {
        const res = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          quality: 0.75,
        });
        if (!res.canceled && res.assets[0]) {
          setImageUri(res.assets[0].uri);
          setImageDims({ width: res.assets[0].width, height: res.assets[0].height });
        }
      }
    } catch {
      setMediaNotice('Could not open picker on this device.');
    }
  };

  const toggleCheck = (key: QualityChecklistKey) => {
    setChecklist((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handlePublish = () => {
    const created = onPublish(draft);
    onCreatedOpenRoom(created);
  };

  return (
    <View style={styles.card}>
      {/* Interactive 4-Step Progress Bar */}
      <View style={styles.stepBar}>
        {s.wizardSteps.map((label, idx) => {
          const active = step === idx;
          const done = step > idx;
          return (
            <Pressable
              key={label}
              onPress={() => setStep(idx as 0 | 1 | 2 | 3)}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[
                styles.stepPill,
                active && styles.stepPillActive,
                done && styles.stepPillDone,
              ]}
            >
              <Text
                style={[
                  styles.stepText,
                  (active || done) && styles.stepTextOn,
                ]}
                numberOfLines={1}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* STEP 1: Produce Details & Image */}
      {step === 0 ? (
        <View style={styles.stepBody}>
          <View style={styles.photoRow}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.previewImg} resizeMode="cover" />
            ) : (
              <View style={styles.previewPlaceholder}>
                <CommodityIcon id={commodityId} size={56} />
              </View>
            )}

            <View style={styles.photoActions}>
              <Pressable onPress={() => void pickImage(true)} style={styles.photoBtn}>
                <Text style={styles.photoBtnText}>{s.addPhotoCamera}</Text>
              </Pressable>
              <Pressable
                onPress={() => void pickImage(false)}
                style={[styles.photoBtn, styles.photoBtnAlt]}
              >
                <Text style={styles.photoBtnAltText}>{s.addPhotoGallery}</Text>
              </Pressable>
              {imageUri ? (
                <Pressable
                  onPress={() => {
                    setImageUri(null);
                    setImageDims({});
                  }}
                  style={styles.removeBtn}
                >
                  <Text style={styles.removeBtnText}>{s.removePhoto}</Text>
                </Pressable>
              ) : null}
            </View>
          </View>
          {mediaNotice ? <Text style={styles.noticeText}>{mediaNotice}</Text> : null}

          <Text style={styles.fieldLabel}>{s.commodityLabel}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
            {COMMODITIES.map((c) => {
              const active = c.id === commodityId;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => setCommodityId(c.id)}
                  style={[styles.commChip, active && styles.commChipActive]}
                >
                  <CommodityIcon id={c.id} size={22} />
                  <Text style={[styles.commText, active && styles.commTextActive]}>
                    {c.name[lang]}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.formGrid}>
            <View style={styles.formCell}>
              <Text style={styles.fieldLabel}>
                {s.quantityLabel} ({commodity.unitLabel[lang].replace('₹/', '')})
              </Text>
              <TextInput
                value={quantityText}
                onChangeText={setQuantityText}
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
            <View style={styles.formCell}>
              <Text style={styles.fieldLabel}>{s.harvestDateLabel}</Text>
              <TextInput value={harvestDate} onChangeText={setHarvestDate} style={styles.input} />
            </View>
            <View style={styles.formCell}>
              <Text style={styles.fieldLabel}>{s.locationLabel}</Text>
              <TextInput value={locationName} onChangeText={setLocationName} style={styles.input} />
            </View>
            <View style={styles.formCell}>
              <Text style={styles.fieldLabel}>{s.districtLabel}</Text>
              <TextInput value={district} onChangeText={setDistrict} style={styles.input} />
            </View>
            <View style={styles.formCell}>
              <Text style={styles.fieldLabel}>{s.sellerNameLabel}</Text>
              <TextInput value={sellerName} onChangeText={setSellerName} style={styles.input} />
            </View>
            <View style={styles.formCell}>
              <Text style={styles.fieldLabel}>{s.descriptionLabel}</Text>
              <TextInput value={description} onChangeText={setDescription} style={styles.input} />
            </View>
          </View>
        </View>
      ) : null}

      {/* STEP 2: AI-Assisted Visual Checklist & Farmer Grade */}
      {step === 1 ? (
        <View style={styles.stepBody}>
          <Text style={styles.sectionTitle}>{s.qualityTitle}</Text>
          <Text style={styles.sectionSub}>{s.qualitySubtitle}</Text>

          <View style={styles.obsBox}>
            {qualityAssessment.visualObservations.map((obs, idx) => (
              <Text key={idx} style={styles.obsText}>
                • {obs[lang]}
              </Text>
            ))}
            <Text style={styles.disclosureNote}>{qualityAssessment.uncertaintyNotice[lang]}</Text>
          </View>

          <Text style={styles.fieldLabel}>{s.checklistLabel}</Text>
          <View style={styles.checkGrid}>
            {CHECKLIST_KEYS.map((key) => {
              const checked = checklist.includes(key);
              return (
                <Pressable
                  key={key}
                  onPress={() => toggleCheck(key)}
                  style={[styles.checkTile, checked && styles.checkTileActive]}
                >
                  <Text style={[styles.checkTileText, checked && styles.checkTileTextActive]}>
                    {checked ? '✓ ' : '○ '}
                    {s.checklistItems[key]}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>{s.gradeLabel}</Text>
          <View style={styles.gradeRow}>
            {GRADE_KEYS.map((g) => {
              const active = grade === g;
              return (
                <Pressable
                  key={g}
                  onPress={() => setGrade(g)}
                  style={[styles.gradeBtn, active && styles.gradeBtnActive]}
                >
                  <Text style={[styles.gradeBtnText, active && styles.gradeBtnTextActive]}>
                    {s.grades[g]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* STEP 3: Uzhavu Price Advisor */}
      {step === 2 ? (
        <View style={styles.stepBody}>
          <Text style={styles.sectionTitle}>{s.advisorTitle}</Text>

          <Text style={styles.fieldLabel}>{s.advisorMandiRef}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
            {MANDI_MARKETS.map((m) => {
              const active = m.id === referenceMandiId;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => setReferenceMandiId(m.id)}
                  style={[styles.mandiChip, active && styles.mandiChipActive]}
                >
                  <Text style={[styles.mandiChipText, active && styles.mandiChipTextActive]}>
                    {m.name[lang]}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.advisorBento}>
            <View style={styles.advTile}>
              <Text style={styles.advLabel}>{s.advisorRange}</Text>
              <Text style={styles.advVal}>
                ₹{advisor.indicativeRangeLow} – ₹{advisor.indicativeRangeHigh}
              </Text>
              <Text style={styles.advSub}>
                {advisor.referenceMandiName[lang]} Modal: ₹{advisor.mandiModalPrice}
              </Text>
            </View>

            <View style={[styles.advTile, styles.advTileGreen]}>
              <Text style={styles.advLabel}>{s.advisorSuggestedStart}</Text>
              <Text style={styles.advVal}>₹{advisor.suggestedStartingBid}</Text>
              <Text style={styles.advSub}>
                {s.advisorGrossExpected}: ₹{advisor.expectedGrossAtSuggested.toLocaleString('en-IN')}
              </Text>
            </View>
          </View>

          <View style={styles.explainBox}>
            <Text style={styles.explainText}>{advisor.calculationExplanation[lang]}</Text>
            <Text style={styles.disclosureNote}>{advisor.disclaimer[lang]}</Text>
          </View>

          <View style={styles.formGrid}>
            <View style={styles.formCell}>
              <Text style={styles.fieldLabel}>{s.editableStartingBid}</Text>
              <TextInput
                value={startingBidText}
                onChangeText={setStartingBidText}
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
            <View style={styles.formCell}>
              <Text style={styles.fieldLabel}>{s.reservePriceOptional}</Text>
              <TextInput
                value={reserveText}
                onChangeText={setReserveText}
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
          </View>
        </View>
      ) : null}

      {/* STEP 4: Settings + Smart Auction Readiness Score + Preview */}
      {step === 3 ? (
        <View style={styles.stepBody}>
          {/* Settings */}
          <View style={styles.formGrid}>
            <View style={styles.formCell}>
              <Text style={styles.fieldLabel}>{s.durationMinutesLabel}</Text>
              <View style={styles.durRow}>
                {DURATION_OPTIONS.map((min) => {
                  const active = durationMinutes === min;
                  return (
                    <Pressable
                      key={min}
                      onPress={() => setDurationMinutes(min)}
                      style={[styles.durChip, active && styles.durChipActive]}
                    >
                      <Text style={[styles.durText, active && styles.durTextActive]}>
                        {min}m
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.formCell}>
              <Text style={styles.fieldLabel}>{s.minIncrementLabel}</Text>
              <TextInput
                value={minIncrementText}
                onChangeText={setMinIncrementText}
                keyboardType="numeric"
                style={styles.input}
              />
            </View>
          </View>

          <Text style={styles.fieldLabel}>{s.pickupLabel}</Text>
          <View style={styles.gradeRow}>
            {PICKUP_KEYS.map((pk) => {
              const active = pickupPreference === pk;
              return (
                <Pressable
                  key={pk}
                  onPress={() => setPickupPreference(pk)}
                  style={[styles.gradeBtn, active && styles.gradeBtnActive]}
                >
                  <Text style={[styles.gradeBtnText, active && styles.gradeBtnTextActive]}>
                    {s.pickups[pk]}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {/* Innovation C: Smart Auction Readiness Score */}
          <View style={styles.readinessCard}>
            <View style={styles.readyTop}>
              <Text style={styles.readyTitle}>{s.readinessTitle}</Text>
              <View style={styles.readyBadge}>
                <Text style={styles.readyScoreText}>{readiness.score}/100</Text>
              </View>
            </View>

            <View style={styles.readyFactors}>
              {readiness.factors.map((f) => (
                <View key={f.key} style={styles.factorChip}>
                  <Text style={[styles.factorText, f.met && styles.factorTextMet]}>
                    {f.met ? '✓ ' : '• '}
                    {f.label[lang]} ({f.points}/{f.maxPoints})
                  </Text>
                </View>
              ))}
            </View>
            <Text style={styles.disclosureNote}>{readiness.note[lang]}</Text>
          </View>

          {/* Preview Summary */}
          <View style={styles.previewCard}>
            <Text style={styles.previewHeading}>{s.previewHeading}</Text>
            <Text style={styles.previewText}>
              {commodity.name[lang]} · {quantityNum} {commodity.unitLabel[lang].replace('₹/', '')} · Grade {grade}
            </Text>
            <Text style={styles.previewText}>
              {s.startingBidLabel}: ₹{draft.startingBidPerUnit} · {durationMinutes} min · {locationName}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Wizard Navigation */}
      <View style={styles.navRow}>
        {step > 0 ? (
          <Pressable
            onPress={() => setStep((prev) => (prev - 1) as 0 | 1 | 2 | 3)}
            style={styles.backStepBtn}
          >
            <Text style={styles.backStepText}>{s.stepBack}</Text>
          </Pressable>
        ) : (
          <View />
        )}

        {step < 3 ? (
          <Pressable
            onPress={() => setStep((prev) => (prev + 1) as 0 | 1 | 2 | 3)}
            style={styles.nextStepBtn}
          >
            <Text style={styles.nextStepText}>{s.stepNext}</Text>
          </Pressable>
        ) : (
          <Pressable onPress={handlePublish} style={styles.publishBtn}>
            <Text style={styles.publishBtnText}>{s.publishDemoBtn}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: colors.white,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.md,
    padding: spacing.sm + 4,
    gap: spacing.sm,
    ...hardShadow(3),
  },
  stepBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  stepPill: {
    flexGrow: 1,
    flexBasis: '22%',
    minWidth: 110,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    paddingVertical: 6,
    alignItems: 'center',
  },
  stepPillActive: {
    backgroundColor: colors.sunset,
    borderColor: colors.brown,
  },
  stepPillDone: {
    backgroundColor: colors.palm,
    borderColor: colors.brown,
  },
  stepText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.brown,
  },
  stepTextOn: {
    color: colors.white,
    fontFamily: fonts.headingBold,
  },
  stepBody: {
    gap: spacing.xs + 2,
  },
  photoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  previewImg: {
    width: 82,
    height: 82,
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderColor: colors.brown,
  },
  previewPlaceholder: {
    width: 82,
    height: 82,
    borderRadius: radius.sm,
    borderWidth: border.width,
    borderStyle: 'dashed',
    borderColor: colors.brown,
    backgroundColor: colors.cream,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoActions: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  photoBtn: {
    backgroundColor: colors.palm,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  photoBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 11.5,
    color: colors.white,
  },
  photoBtnAlt: {
    backgroundColor: colors.turmeric,
  },
  photoBtnAltText: {
    fontFamily: fonts.headingBold,
    fontSize: 11.5,
    color: colors.brown,
  },
  removeBtn: {
    backgroundColor: '#FFF4F1',
    borderWidth: 1.5,
    borderColor: colors.maroon,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  removeBtnText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.maroon,
  },
  noticeText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.saffron,
  },
  fieldLabel: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.brown,
  },
  hRow: {
    gap: 6,
    paddingVertical: 2,
  },
  commChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  commChipActive: {
    backgroundColor: colors.palm,
  },
  commText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11.5,
    color: colors.brown,
  },
  commTextActive: {
    color: colors.white,
    fontFamily: fonts.headingBold,
  },
  formGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  formCell: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 165,
    gap: 3,
  },
  input: {
    height: 36,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: 8,
    paddingHorizontal: 10,
    fontFamily: fonts.body,
    fontSize: 12.5,
    color: colors.brown,
  },
  sectionTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 15,
    color: colors.brown,
  },
  sectionSub: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11.5,
    lineHeight: 17,
    color: colors.brown,
    opacity: 0.82,
  },
  obsBox: {
    backgroundColor: colors.waterLight,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.xs + 3,
    gap: 3,
  },
  obsText: {
    fontFamily: fonts.body,
    fontSize: 11.5,
    color: colors.brown,
  },
  disclosureNote: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    lineHeight: 15,
    color: colors.brown,
    opacity: 0.78,
  },
  checkGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  checkTile: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 165,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  checkTileActive: {
    backgroundColor: colors.waterLight,
    borderColor: colors.palm,
  },
  checkTileText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11.5,
    color: colors.brown,
  },
  checkTileTextActive: {
    fontFamily: fonts.headingBold,
    color: colors.palmDark,
  },
  gradeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  gradeBtn: {
    flexGrow: 1,
    minWidth: 120,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  gradeBtnActive: {
    backgroundColor: colors.palm,
  },
  gradeBtnText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11.5,
    color: colors.brown,
    textAlign: 'center',
  },
  gradeBtnTextActive: {
    color: colors.white,
    fontFamily: fonts.headingBold,
  },
  mandiChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    backgroundColor: colors.cream,
  },
  mandiChipActive: {
    backgroundColor: colors.sunset,
  },
  mandiChipText: {
    fontFamily: fonts.headingMedium,
    fontSize: 11,
    color: colors.brown,
  },
  mandiChipTextActive: {
    color: colors.white,
  },
  advisorBento: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  advTile: {
    flexGrow: 1,
    flexBasis: '47%',
    minWidth: 180,
    backgroundColor: colors.skyCream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.xs + 3,
    gap: 2,
  },
  advTileGreen: {
    backgroundColor: colors.waterLight,
    borderColor: colors.palm,
  },
  advLabel: {
    fontFamily: fonts.headingMedium,
    fontSize: 10.5,
    color: colors.saffron,
  },
  advVal: {
    fontFamily: fonts.heading,
    fontSize: 20,
    color: colors.brown,
  },
  advSub: {
    fontFamily: fonts.bodyRegular,
    fontSize: 11,
    color: colors.brown,
    opacity: 0.84,
  },
  explainBox: {
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.clothShade,
    borderRadius: radius.sm,
    padding: spacing.xs + 3,
    gap: 3,
  },
  explainText: {
    fontFamily: fonts.body,
    fontSize: 11.5,
    lineHeight: 17,
    color: colors.brown,
  },
  durRow: {
    flexDirection: 'row',
    gap: 6,
  },
  durChip: {
    flex: 1,
    height: 36,
    backgroundColor: colors.cream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durChipActive: {
    backgroundColor: colors.sunset,
  },
  durText: {
    fontFamily: fonts.latinBold,
    fontSize: 12,
    color: colors.brown,
  },
  durTextActive: {
    color: colors.white,
  },
  readinessCard: {
    backgroundColor: colors.skyCream,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.xs + 4,
    gap: 6,
  },
  readyTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  readyTitle: {
    fontFamily: fonts.headingBold,
    fontSize: 13.5,
    color: colors.brown,
  },
  readyBadge: {
    backgroundColor: colors.palm,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.brown,
    paddingHorizontal: 10,
    paddingVertical: 2,
  },
  readyScoreText: {
    fontFamily: fonts.latinBold,
    fontSize: 12,
    color: colors.white,
  },
  readyFactors: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 5,
  },
  factorChip: {
    backgroundColor: colors.white,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.clothShade,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  factorText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 10.5,
    color: colors.brown,
    opacity: 0.72,
  },
  factorTextMet: {
    fontFamily: fonts.headingMedium,
    color: colors.palmDark,
    opacity: 1,
  },
  previewCard: {
    backgroundColor: colors.waterLight,
    borderWidth: 1.5,
    borderColor: colors.brown,
    borderRadius: radius.sm,
    padding: spacing.xs + 4,
    gap: 2,
  },
  previewHeading: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.palmDark,
  },
  previewText: {
    fontFamily: fonts.body,
    fontSize: 12,
    color: colors.brown,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingTop: 4,
  },
  backStepBtn: {
    backgroundColor: colors.cream,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
  },
  backStepText: {
    fontFamily: fonts.headingBold,
    fontSize: 12,
    color: colors.brown,
  },
  nextStepBtn: {
    backgroundColor: colors.turmeric,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    ...hardShadow(2),
  },
  nextStepText: {
    fontFamily: fonts.headingBold,
    fontSize: 12.5,
    color: colors.brown,
  },
  publishBtn: {
    backgroundColor: colors.palm,
    borderWidth: border.width,
    borderColor: colors.brown,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    ...hardShadow(2),
  },
  publishBtnText: {
    fontFamily: fonts.headingBold,
    fontSize: 13,
    color: colors.white,
  },
});

export default CreateAuctionWizard;
