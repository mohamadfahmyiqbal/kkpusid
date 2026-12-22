import React from 'react';
<Col lg={4}>
          <SummaryCard
            summary={summary}
            balanceSummary={balanceSummary}
            transactionsLength={transactions.length}
            simpananWajib={balanceSummary?.balance}
          />
        </Col>