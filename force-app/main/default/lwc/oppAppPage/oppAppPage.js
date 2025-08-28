import { LightningElement, wire, track } from 'lwc';
import getOpportunityDashboardData from '@salesforce/apex/OpportunityDashboardController.getOpportunityDashboardData';
import { NavigationMixin } from 'lightning/navigation';

export default class OppAppPage extends NavigationMixin(LightningElement) {
    @track allOpportunities = [];
    @track opportunities = [];
    @track currentPage = 1;
    @track totalPages = 0;
    @track recordsPerPage = 5;

    @wire(getOpportunityDashboardData)
    wiredOpportunities({ error, data }) {
        if (data) {
            this.allOpportunities = data.opportunities;
            this.calculateTotalPages();
            this.updateDisplayedRecords();
            console.log(data);
            console.log(this.allOpportunities);
        } else if (error) {
            console.error('ERROR::' + error);
        }
    }

    calculateTotalPages() {
        this.totalPages = Math.ceil(this.allOpportunities.length / this.recordsPerPage);
    }

    updateDisplayedRecords() {
        const start = (this.currentPage - 1) * this.recordsPerPage;
        const end = start + this.recordsPerPage;
        this.opportunities = this.allOpportunities.slice(start, end).map(opp => ({
            ...opp,
            stageBadgeClass: this.getStageClass(opp.StageName)
        }));
    }

    handleNewOpportunity() {
        this[NavigationMixin.Navigate]({
            type: 'standard__objectPage',
            attributes: {
                objectApiName: 'Opportunity',
                actionName: 'new'
            }
        });
    }

    openOpportunityRecord(event) {
        const recordId = event.target.dataset.id;
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: recordId,
                objectApiName: 'Opportunity',
                actionName: 'view'
            }
        });
    }

    handleImport() {
        window.open('/lightning/setup/DataImporter/page', '_blank');
    }

    handleExport() {
        window.open('/lightning/setup/DataManagementExport/page', '_blank');
    }
    
    formatCurrency(amount) {
        if (amount) {
            return new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD'
            }).format(amount);
        }
        return '';
    }

    formatDate(dateValue) {
        if (dateValue) {
            return new Date(dateValue).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
        }
        return '';
    }

    formatProbability(probability) {
        return probability ? probability + '%' : '0%';
    }

    // Method to get stage badge class
    getStageClass(stageName) {
        const baseClass = 'stage-badge';
        
        switch(stageName?.toLowerCase()) {
            case 'new':
                return `${baseClass} stage-new`;
            case 'qualified':
                return `${baseClass} stage-qualified`;
            case 'demo':
                return `${baseClass} stage-demo`;
            case 'proposal':
                return `${baseClass} stage-proposal`;
            case 'legal':
                return `${baseClass} stage-legal`;
            case 'closed won':
                return `${baseClass} stage-closed-won`;
            case 'closed lost':
                return `${baseClass} stage-closed-lost`;
            default:
                return `${baseClass} stage-default`;
        }
    }

    // Pagination Methods
    get pageNumbers() {
        const pages = [];
        for (let i = 1; i <= this.totalPages; i++) {
            pages.push({
                number: i,
                isActive: i === this.currentPage
            });
        }
        return pages;
    }

    get isFirstPage() {
        return this.currentPage === 1;
    }

    get isLastPage() {
        return this.currentPage === this.totalPages;
    }

    handlePreviousPage() {
        if (this.currentPage > 1) {
            this.currentPage--;
            this.updateDisplayedRecords();
        }
    }

    handleNextPage() {
        if (this.currentPage < this.totalPages) {
            this.currentPage++;
            this.updateDisplayedRecords();
        }
    }

    handlePageClick(event) {
        const pageNumber = parseInt(event.target.dataset.page);
        if (pageNumber !== this.currentPage) {
            this.currentPage = pageNumber;
            this.updateDisplayedRecords();
        }
    }

    getPageClass(page) {
        return page.isActive ? 'page-number active' : 'page-number';
    }
}