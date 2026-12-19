export default function FujiPrint() {
  return (
    <svg
      role="img"
      aria-label="Woodblock-inspired print of Mount Fuji"
      viewBox="0 0 690 570"
      className="block h-full w-full"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <linearGradient id="sky" x2="0%" y2="100%">
          <stop stopColor="#e6b388" />
          <stop offset="1" stopColor="#f3d7aa" />
        </linearGradient>
        <linearGradient id="water" x2="0%" y2="100%">
          <stop stopColor="#82958a" />
          <stop offset="1" stopColor="#354f48" />
        </linearGradient>
        <pattern id="engraving" width="5" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 1h5" stroke="#362c20" strokeOpacity=".08" />
        </pattern>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency=".79" numOctaves="3" seed="12" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <clipPath id="fuji">
          <path d="M0 494C91 442 161 402 230 334c35-33 63-67 90-102l21-11 20 5 15-10 19 8c20 20 40 56 62 84 72 98 137 137 233 183v79H0Z" />
        </clipPath>
      </defs>
      <path fill="url(#sky)" d="M0 0h690v570H0z" />
      <g fill="#f7dfb3" opacity=".78">
        <path d="M0 106h109l25-7h37l20 7h44l17 5H0Zm0 17h124l29-5h54l22 5H0Zm462-21h234v7H434Zm77 20h151v6H511Z" />
        <path d="M0 250h182l32-8h38l14 5h42l17 5H0Zm0 17h218l-26 4H0Zm445-32h42l21-7h53l17 7h112v7H426Zm71 22h174v6H492Z" />
        <path d="M0 309h120l22-6h36l9 6h46l-21 5H0Zm544-10h146v6H511Z" />
      </g>
      <path
        d="M0 408q49-16 79-11l53-25 55 22 50-28 67 32 65 18 108-25 44-25 44 19 24-7 39 3 62 22v167H0Z"
        fill="#9a9e7c"
      />
      <path
        d="M0 444q32-24 95-22 45-27 109-26l62 16 142 29 160-47q76 9 122 48v128H0Z"
        fill="#707f6e"
      />
      <g clipPath="url(#fuji)">
        <path fill="#596e65" d="M0 200h690v370H0z" />
        <path d="M354 222 234 454l-80 116H0v-93l241-147Z" fill="#74877a" />
        <path d="m380 219 75 138 121 111 114 44v58H370l-22-111 48-136Z" fill="#435e56" />
        <path d="m344 225-27 164-86 143 56 38h90l-30-105 38-125Z" fill="#687d72" />
        <path
          d="m311 223 26-12 60 3 61 77 25 44-32-13-20-29 2 26-17-14 6 32-27-20-12-35-14 21-1 39-21-25-12 19 3-47-19 24-13-11-25 37 6-40-38 38-27 2Z"
          fill="#f5e6c8"
        />
        <path
          d="m362 222-14 24-16-1-13 30 19-11 15 15 15-32 23 13-15-25 18 4-10-21Z"
          fill="#cfcbb0"
        />
        <g fill="none" stroke="#eee2bf" strokeWidth=".85" opacity=".36">
          {Array.from({ length: 16 }, (_, i) => (
            <path
              key={i}
              d={`M${318 + i * 5} ${235 + (i % 3) * 12} Q${235 + i * 14} 420 ${28 + i * 43} 536`}
            />
          ))}
        </g>
        <path fill="url(#engraving)" d="M0 200h690v370H0z" />
      </g>
      <path
        d="M0 475c89-15 154-10 227 2 68 12 118 12 210 0s162-15 253-5v98H0Z"
        fill="url(#water)"
      />
      <g stroke="#eed8a8" strokeWidth="1" fill="none" opacity=".56">
        {Array.from({ length: 15 }, (_, i) => (
          <path
            key={i}
            d={`M${-80 + (i % 3) * 43} ${486 + i * 7}q107 -14 195 -2t193 0t190 0t158 -1`}
          />
        ))}
      </g>
      <path
        d="M0 476q62-5 130 32 76 9 135 62H0Zm690-30q-51 11-77 42-42 18-71 50l-41 32h189Z"
        fill="#2e453e"
      />
      <path
        d="M0 492q79 7 132 43 54 6 85 35H0Zm690-19q-48 4-84 43-63 26-77 54h161Z"
        fill="#243730"
      />
      <g stroke="#243730" strokeLinecap="round" fill="none">
        <path
          d="M28 558q10-92 58-186m-40 114q32-12 89-6m-76-29q27-22 66-24m-46-40q38-5 76-30m-73 18q7-38-7-61m-33 142q-21-34-43-42"
          strokeWidth="5"
        />
        <path
          d="M645 552q-8-80-44-147m33 81-62-16m48-25-48-20m32-15 36-30m-111 171 18-57"
          strokeWidth="4"
        />
      </g>
      <g fill="#2e453b">
        <path d="M0 410q19-14 40 14t10 18L0 432Zm41-105q13-19 30-11 29-8 43 14 14 4 14 18l-13 4-78-12Zm52 61q14-16 34-20 16-14 42-8 16-3 29 12l-14 9-76 17Zm-29 58q22-13 38-10 22-14 41-3l10 13-18 8-75 5Zm-25 57q38-19 76-16 29-9 49 8l-26 8-93 10Z" />
        <path d="M533 419q23-17 45-9 23-6 45 11l-15 9-72-4Zm61-34q18-23 40-19 28-10 56 4v12l-89 11Zm-46 79q19-16 49-6 28 4 42 20l-40 1-51-7Z" />
      </g>
      <rect
        width="690"
        height="570"
        filter="url(#grain)"
        opacity=".22"
        style={{ mixBlendMode: "multiply" }}
      />
      <rect
        x="12"
        y="12"
        width="666"
        height="546"
        fill="none"
        stroke="#f8e8bf"
        strokeOpacity=".65"
      />
      <g stroke="#563827" strokeWidth="1.5" fill="none">
        <path d="m122 194 10-2 9 4 10-2m-12-13 9-3 8 3 10-4m351 4 9-3 10 3 10-5" />
      </g>
    </svg>
  );
}
