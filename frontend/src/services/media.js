const LOAN_MEDIA_MAP = {
  'home-loan': {
    src: '/images/home-loan-family.jpg',
    alt: 'Young Indian couple holding house keys in a sunlit living room',
  },
  'top-up-loan': {
    src: '/images/home-loan-family.jpg',
    alt: 'Homeowners planning an interior upgrade with housing top-up finance',
  },
  'construction-finance': {
    src: '/images/home-loan-family.jpg',
    alt: 'Modern residential property financed through structured construction credit',
  },
  'business-loan': {
    src: '/images/business-msme.jpg',
    alt: 'Indian business owner reviewing operations on a laptop in a sunlit workshop',
  },
  'group-finance': {
    src: '/images/business-msme.jpg',
    alt: 'Small enterprise entrepreneur managing micro-business working capital',
  },
  'loan-against-share': {
    src: '/images/advisory-office.jpg',
    alt: 'Financial advisor reviewing equity portfolio and credit limits',
  },
  'gold-loan': {
    src: '/images/gold-finance.jpg',
    alt: '22K gold jewellery presented for rapid bank appraisal',
  },
  'agriculture-loan': {
    src: '/images/gold-finance.jpg',
    alt: 'Secured agricultural and rural asset finance appraisal',
  },
  'education-loan': {
    src: '/images/education-campus.jpg',
    alt: 'Indian graduate student studying in a modern university library',
  },
  'personal-loan': {
    src: '/images/advisory-office.jpg',
    alt: 'Personal credit specialist consulting with borrower in Mumbai office',
  },
  'instant-loan': {
    src: '/images/advisory-office.jpg',
    alt: 'Fast digital personal loan verification consultation',
  },
  'vehicle-loan': {
    src: '/images/advisory-office.jpg',
    alt: 'Auto finance advisor finalizing vehicle loan terms',
  },
  'credit-card': {
    src: '/images/advisory-office.jpg',
    alt: 'Credit advisory review for banking card products',
  },
};

const BLOG_CATEGORY_MEDIA = {
  'Home Buying': '/images/home-loan-family.jpg',
  'MSME & Business': '/images/business-msme.jpg',
  'Personal Finance': '/images/gold-finance.jpg',
  Education: '/images/education-campus.jpg',
  Agriculture: '/images/advisory-office.jpg',
  'Credit Health': '/images/advisory-office.jpg',
};

export function getLoanMedia(slug) {
  return (
    LOAN_MEDIA_MAP[slug] || {
      src: '/images/advisory-office.jpg',
      alt: 'SAB Loanss credit advisory desk',
    }
  );
}

export function getBlogCover(post) {
  if (post?.cover_image) return post.cover_image;
  return BLOG_CATEGORY_MEDIA[post?.category] || '/images/advisory-office.jpg';
}
