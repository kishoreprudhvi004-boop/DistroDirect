import { LightningElement, wire, track } from 'lwc';
import getRecentLeadsData from '@salesforce/apex/AccountControllerDashboard.getLeadDashboardData';
import { NavigationMixin } from 'lightning/navigation';

export default class PartnerAccountDashboard extends NavigationMixin(LightningElement) {
    @track allLeads = [];
    @track leads = [];
    @track currentPage = 1;
    @track totalPages = 0;
    @track recordsPerPage = 5;

    // Account Information (you can wire this from Apex if needed)
    accountInfo = {
        name: 'Harmony Records',
        tier: 'Premium',
        region: 'Australia & New Zealand',
        status: 'Active',
        primaryContact: 'sarah.mitchell@harmonyrecords.com',
        goLiveDate: 'March 15, 2024',
        currentPlan: 'Premium Distribution + GroupSpeed',
        monthlyRevenue: '$2,850 AUD'
    };

    @wire(getRecentLeadsData)
    wiredLeads({ error, data }) {
        if (data) {
            this.allLeads = this.processLeadsData(data.leads || []);
            this.calculateTotalPages();
            this.updateDisplayedRecords();
            console.log('Leads data:', this.allLeads);
        } else if (error) {
            console.error('ERROR fetching leads:', error);
        }
    }

    processLeadsData(rawLeads) {
        return rawLeads.map(lead => ({
            ...lead,
            statusClass: this.getStatusClass(lead.Status),
            formattedDate: this.formatDate(lead.CreatedDate)
        }));
    }

    calculateTotalPages() {
        this.totalPages = Math.ceil(this.allLeads.length / this.recordsPerPage);
    }

    updateDisplayedRecords() {
        const start = (this.currentPage - 1) * this.recordsPerPage;
        const end = start + this.recordsPerPage;
        this.leads = this.allLeads.slice(start, end);
    }

    // Header Actions
    handleEdit() {
        // Navigate to account edit page
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: this.accountInfo.recordId, // You'll need to get this from your data
                objectApiName: 'Account',
                actionName: 'edit'
            }
        });
    }

    handleNewStore() {
        // Navigate to new opportunity or custom store creation
        this[NavigationMixin.Navigate]({
            type: 'standard__objectPage',
            attributes: {
                objectApiName: 'Opportunity',
                actionName: 'new'
            }
        });
    }

    // Leads Actions
    handleNewLead() {
        this[NavigationMixin.Navigate]({
            type: 'standard__objectPage',
            attributes: {
                objectApiName: 'Lead',
                actionName: 'new'
            }
        });
    }

    openLeadRecord(event) {
        const recordId = event.target.dataset.id;
        this[NavigationMixin.Navigate]({
            type: 'standard__recordPage',
            attributes: {
                recordId: recordId,
                objectApiName: 'Lead',
                actionName: 'view'
            }
        });
    }

    handleImport() {
        // Navigate to data import wizard
        window.open('/lightning/setup/DataImporter/page', '_blank');
    }

    handleExport() {
        // Navigate to data export wizard
        window.open('/lightning/setup/DataManagementExport/page', '_blank');
    }

    // Utility Methods
    getStatusClass(status) {
        const baseClass = 'status-badge';
        switch (status?.toLowerCase()) {
            case 'new':
                return `${baseClass} new`;
            case 'qualified':
                return `${baseClass} qualified`;
            case 'contacted':
                return `${baseClass} contacted`;
            case 'working - contacted':
                return `${baseClass} working`;
            case 'unqualified':
                return `${baseClass} unqualified`;
            default:
                return `${baseClass} default`;
        }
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

    // Pagination Properties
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
        return this.currentPage === this.totalPages || this.totalPages === 0;
    }

    get showPagination() {
        return this.totalPages > 1;
    }

    // Pagination Methods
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
}