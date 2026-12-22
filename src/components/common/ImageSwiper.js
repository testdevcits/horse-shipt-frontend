import { useState } from "react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination } from "swiper/modules";
import { RiImageAddLine } from "react-icons/ri";

import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

const ImageSwiper = ({
  images = [],
  className = "",
  altPrefix = "image",
  fallbackText = "No image",
  showNavigation = true,
  showPagination = true,
  topContent,
  bottomContent,
  imageClassName = "",
  imageFit = "cover",
  fillBackground = false,
  dynamicAspectRatio = false,

  onSlideChange   
}) => {
  const [aspectRatio, setAspectRatio] = useState(null);

  return (
    <div
      className={`relative overflow-hidden bg-slate-100 ${className}`}
      style={dynamicAspectRatio ? { aspectRatio: aspectRatio || "4 / 3" } : undefined}
    >
      {images?.length ? (
        <Swiper
          modules={[Navigation, Pagination]}
          navigation={showNavigation}
          pagination={showPagination ? { clickable: true } : false}
          loop={images.length > 1}
           onSlideChange={onSlideChange}
          className="h-full w-full"
        >
          {images.map((image, index) => (
            <SwiperSlide key={index}>
              <div className="relative h-full w-full group">
                {image?.url ? (
                  <>
                    {fillBackground && (
                      <img
                        src={image.url}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 h-full w-full scale-150 object-cover opacity-45 blur-2xl"
                      />
                    )}
                    <img
                      src={image.url}
                      alt={image?.alt || `${altPrefix}-${index + 1}`}
                      loading="lazy"
                      decoding="async"
                      className={`relative z-10 h-full w-full ${imageClassName}`}
                      onLoad={(event) => {
                        if (dynamicAspectRatio && index === 0) {
                          const { naturalWidth, naturalHeight } = event.currentTarget;
                          if (naturalWidth && naturalHeight) {
                            setAspectRatio(`${naturalWidth} / ${naturalHeight}`);
                          }
                        }
                      }}
                      style={{
                        objectFit: imageFit,
                        objectPosition: "center",
                      }}
                    />
                  </>
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center text-slate-400">
                    <RiImageAddLine className="text-3xl" />
                    <span className="mt-1 text-xs">{fallbackText}</span>
                  </div>
                )}

                {topContent && topContent(index, image)}
                {bottomContent && bottomContent(index, image)}
              </div>
            </SwiperSlide>
          ))}
        </Swiper>
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center text-slate-400">
          <RiImageAddLine className="text-3xl" />
          <span className="mt-1 text-xs">{fallbackText}</span>
        </div>
      )}
    </div>
  );
};

export default ImageSwiper;
