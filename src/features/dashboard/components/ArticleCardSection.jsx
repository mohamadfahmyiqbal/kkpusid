import React from 'react';
import { useCallback } from "react";
import { Card, Button, Row, Col } from "react-bootstrap";
import { 
  MdChevronRight, 
  MdArticle, 
  MdAccessTime,
  MdCollectionsBookmark
} from "react-icons/md";

/**
 * Mapping gradasi untuk thumbnail artikel agar variatif
 */
const gradients = [
  "linear-gradient(135deg, #60a5fa 0%, #3b82f6 100%)",
  "linear-gradient(135deg, #34d399 0%, #10b981 100%)",
  "linear-gradient(135deg, #f472b6 0%, #db2777 100%)",
];

const ArticleCard = React.memo(({ item, index, onReadArticle }) => {
  const handleClick = useCallback(() => {
    if (onReadArticle) onReadArticle(item.id);
  }, [item.id, onReadArticle]);

  return (
    <div className="dc-article-card-wrapper h-100">
      <button 
        type="button" 
        className="dc-article-card h-100 d-flex flex-column" 
        onClick={handleClick} 
        aria-label={`Baca artikel: ${item.title}`}
      >
        {/* Thumbnail */}
        <div 
          className="dc-article-thumb"
          style={{ background: gradients[index % gradients.length] }}
        >
          <MdArticle size={28} color="white" />
        </div>

        {/* Content */}
        <div className="dc-article-body flex-grow-1 d-flex flex-column">
          <h5 className="dc-article-title">{item.title}</h5>
          <p className="dc-article-desc">{item.desc}</p>

          {/* Footer with meta and action */}
          <div className="dc-article-footer mt-auto pt-3">
            <div className="dc-article-meta d-flex align-items-center justify-content-between">
              <div className="d-flex align-items-center gap-1">
                <MdAccessTime size={14} className="opacity-50" />
                <span>{item.date}</span>
              </div>
              <div className="dc-read-more d-flex align-items-center gap-1">
                <span>Baca Selengkapnya</span>
                <MdChevronRight size={16} />
              </div>
            </div>
          </div>
        </div>
      </button>
    </div>
  );
});

/**
 * Komponen kartu artikel terbaru
 */
const ArticleCardSection = ({ articleData, onSeeAll, onReadArticle }) => {
  // Show max 3 articles in 3-column grid
  const displayData = articleData.slice(0, 3);

  return (
    <section className="mb-4 dc-article-section">
      <div className="d-flex align-items-center justify-content-between mb-3 px-1">
        <div className="d-flex align-items-center gap-2">
          <div className="dc-section-icon bg-success bg-opacity-10 text-success">
            <MdCollectionsBookmark size={20} />
          </div>
          <h5 className="fw-bold mb-0" style={{ fontSize: '1rem', color: '#1e293b' }}>
            Artikel Terbaru
          </h5>
        </div>
        <Button
          variant="link"
          className="p-0 text-decoration-none fw-bold d-flex align-items-center"
          style={{ fontSize: '13px' }}
          onClick={onSeeAll}
        >
          Lihat Semua <MdChevronRight size={18} />
        </Button>
      </div>

      <Row className="g-4">
        {displayData.map((item, i) => (
          <Col xs={12} md={6} lg={4} key={item.id ?? i}>
            <ArticleCard 
              item={item} 
              index={i} 
              onReadArticle={onReadArticle} 
            />
          </Col>
        ))}
      </Row>
    </section>
  );
};

ArticleCard.displayName = "ArticleCard";

export default React.memo(ArticleCardSection);