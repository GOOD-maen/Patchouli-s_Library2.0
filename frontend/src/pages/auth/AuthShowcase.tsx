import { useEffect, useState } from 'react';
import moonWindow from '../../assets/images/auth/moon-window.webp';
import cityNight from '../../assets/images/auth/city-night.webp';
import togetherNight from '../../assets/images/auth/together-night.webp';
import springFlowers from '../../assets/images/auth/spring-flowers.webp';

interface Slide {
  src: string;
  alt: string;
  caption: string;
}

const SLIDES: Slide[] = [
  {
    src: moonWindow,
    alt: '蓝色调的夜晚，一人坐在窗前望月，房间里有天文望远镜与地球仪',
    caption: '月亮照进窗，故事翻开页。',
  },
  {
    src: cityNight,
    alt: '夜色里两人并肩坐在窗前，远眺城市灯火与大桥',
    caption: '夜色深处，总有一盏灯。',
  },
  {
    src: togetherNight,
    alt: '夜色中两个戴头盔的少女并排站在一起',
    caption: '并肩的时候，时间会变慢。',
  },
  {
    src: springFlowers,
    alt: '蓝天下盛开的黄色与粉色花枝',
    caption: '春天翻页，花开成诗。',
  },
];

const INTERVAL_MS = 6000;

/**
 * 登录页左侧的图片轮播：
 * - 每 6 秒淡入切换一张，圆点可手动切
 * - 鼠标悬停不会暂停（一直自动切）
 * - 系统开启「减少动态效果」时不再自动切换，只保留手动点圆点
 * - 图片体积：4 张共约 196 KB（已压成 960×600 WebP）
 */
function AuthShowcase() {
  const [index, setIndex] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduceMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % SLIDES.length);
    }, INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [reduceMotion]);

  return (
    <div className="auth-showcase">
      <div className="auth-showcase__frame">
        {SLIDES.map((slide, i) => (
          <img
            key={slide.src}
            src={slide.src}
            alt={slide.alt}
            className={`auth-showcase__img${i === index ? ' is-active' : ''}`}
            loading={i === 0 ? 'eager' : 'lazy'}
            decoding="async"
            draggable={false}
          />
        ))}
        <div className="auth-showcase__shade" aria-hidden="true" />
      </div>

      <div className="auth-showcase__bar">
        <p className="auth-showcase__caption" key={index}>
          {SLIDES[index].caption}
        </p>
        <div className="auth-showcase__dots" role="group" aria-label="图片切换">
          {SLIDES.map((slide, i) => (
            <button
              key={slide.src}
              type="button"
              className={`auth-showcase__dot${i === index ? ' is-active' : ''}`}
              aria-label={`查看第 ${i + 1} 张图片`}
              aria-current={i === index ? 'true' : undefined}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default AuthShowcase;
