import React, { useState } from 'react';
import {
  BadgeCheck,
  MapPin,
  Pencil,
  School,
} from 'lucide-react';
import SocialIcon from './SocialIcon';
import { useLinksStore } from '../store/useLinksStore';

const SOCIAL_STYLE_MAP = {
  youtube: 'bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-rose-500/30',
  instagram: 'bg-gradient-to-br from-amber-400 via-pink-500 to-purple-600 text-white shadow-pink-500/30',
  tiktok: 'bg-gradient-to-br from-slate-800 to-slate-950 text-white shadow-slate-900/30',
  discord: 'bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-indigo-500/30',
  github: 'bg-gradient-to-br from-slate-700 to-slate-900 text-white shadow-slate-800/30',
  email: 'bg-gradient-to-br from-blue-500 to-blue-600 text-white shadow-blue-500/30',
};

export default function ProfileHero({ onOpenProfileModal }) {
  const { appState, isPublicMode } = useLinksStore();
  const { profile } = appState;

  const [bannerError, setBannerError] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const initials = (profile.name || 'IS')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const activeSocials = (profile.socials || []).filter((s) => s.enabled && s.url);

  return (
    <section className="relative rounded-3xl overflow-hidden glass-card card-3d-surface card-3d-enter mt-2 mb-6">
      {/* Banner Illustration Area */}
      <div className="relative h-48 sm:h-60 md:h-72 w-full overflow-hidden bg-gradient-to-br from-sky-400 via-blue-500 to-indigo-700">
        {!bannerError && profile.bannerUrl ? (
          <img
            src={profile.bannerUrl}
            alt={`Banner ${profile.institution}`}
            onError={() => setBannerError(true)}
            className="w-full h-full object-cover object-[50%_18%] scale-[1.01]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-r from-sky-500 via-blue-600 to-indigo-700">
            <School className="w-20 h-20 text-white/25" />
          </div>
        )}

        {/* Top subtle contrast & Bottom smooth fade into content surface */}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/15 via-transparent to-[#f4f8ff] dark:to-[#0f1c38]" />
        <div className="absolute inset-x-0 bottom-0 h-28 sm:h-32 bg-gradient-to-t from-white/95 via-white/75 to-transparent dark:from-[#0f1c38]/98 dark:via-[#0f1c38]/80 dark:to-transparent" />

        {/* Admin Quick Edit Pill */}
        {!isPublicMode && (
          <button
            type="button"
            onClick={onOpenProfileModal}
            className="absolute top-3.5 right-3.5 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full btn-3d-glass text-xs font-bold text-slate-700 dark:text-slate-100 cursor-pointer"
          >
            <Pencil className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Edit Profil</span>
          </button>
        )}
      </div>

      {/* Overlapping Profile Header Content */}
      <div className="relative px-5 sm:px-8 pb-6 -mt-20 sm:-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-end gap-5">
          {/* Double-bordered Circular Avatar + Verified Badge */}
          <div className="relative shrink-0 self-start sm:self-end">
            <div className="w-28 h-28 sm:w-34 sm:h-34 rounded-full p-1.5 bg-gradient-to-br from-cyan-400 via-white to-blue-500 shadow-xl shadow-blue-900/15">
              <div className="w-full h-full rounded-full overflow-hidden bg-gradient-to-br from-blue-600 to-indigo-700 ring-2 ring-white dark:ring-[#0f1c38] flex items-center justify-center">
                {!avatarError && profile.avatarUrl ? (
                  <img
                    src={profile.avatarUrl}
                    alt={profile.name}
                    onError={() => setAvatarError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-2xl font-extrabold text-white">{initials}</span>
                )}
              </div>
            </div>
            {profile.verified && (
              <div
                className="absolute bottom-1.5 right-1.5 w-8 h-8 rounded-full bg-white dark:bg-[#0f1c38] flex items-center justify-center shadow-md"
                title="Akun Operator Sekolah Terverifikasi"
              >
                <BadgeCheck className="w-7 h-7 text-[#1668FF] fill-[#1668FF] stroke-white" />
              </div>
            )}
          </div>

          {/* Identity Text (High Contrast over bottom fade) */}
          <div className="flex-1 min-w-0 pt-1 sm:pt-6">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {profile.name}
              </h1>
              {profile.verified && (
                <BadgeCheck
                  className="w-6 h-6 text-[#1668FF] fill-[#1668FF] stroke-white shrink-0"
                  aria-label="Terverifikasi"
                />
              )}
            </div>

            <p className="text-sm sm:text-base font-semibold text-slate-700 dark:text-blue-200 mt-0.5">
              {profile.role}
            </p>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                {profile.institution}
              </span>
              <span className="text-slate-400 dark:text-slate-500">|</span>
              <span>{profile.location}</span>
            </div>

            {profile.tagline && (
              <p className="text-xs sm:text-sm italic font-medium text-slate-600 dark:text-slate-300 mt-2">
                &ldquo;{profile.tagline}&rdquo;
              </p>
            )}

            {/* Social Media Row */}
            {activeSocials.length > 0 && (
              <div className="flex flex-wrap items-center gap-2.5 mt-3.5">
                {activeSocials.map((soc) => {
                  const bgClass = SOCIAL_STYLE_MAP[soc.id] || SOCIAL_STYLE_MAP.email;
                  const isMail = soc.url.startsWith('mailto:');
                  return (
                    <a
                      key={soc.id}
                      href={soc.url}
                      target={isMail ? undefined : '_blank'}
                      rel={isMail ? undefined : 'noopener noreferrer'}
                      aria-label={soc.label}
                      title={soc.label}
                      className={`w-8 h-8 rounded-full flex items-center justify-center btn-3d-social cursor-pointer ${bgClass}`}
                    >
                      <SocialIcon id={soc.id} className="w-4 h-4" />
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
